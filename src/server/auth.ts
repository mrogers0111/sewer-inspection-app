import type { Db } from "mongodb";
import { collation, type Row } from "./database";
import { randomBytes, timingSafeEqual } from "node:crypto";
import type { User } from "../domain";
import { empty, HttpError, json, methodNotAllowed, notFound, readObject } from "./http";
import { parseFields, string } from "./schema";

const cookieName = "sewer_session";
const sessionSeconds = 15 * 60;
const organizationSuffix = "'s Organization";
const sha256 = (value: string) => new Bun.CryptoHasher("sha256").update(value).digest("hex");

function sessionToken(request: Request) {
  const value = new Bun.CookieMap(request.headers.get("Cookie") ?? "").get(cookieName);
  return value && /^[a-f0-9]{64}$/.test(value) ? sha256(value) : undefined;
}

export function sessionCookie(response: Response, token: string, secure: boolean, maxAge = sessionSeconds) {
  const value = new Bun.Cookie(cookieName, token, { path: "/", httpOnly: true, sameSite: "lax", secure, maxAge });
  response.headers.append("Set-Cookie", value.serialize());
  return response;
}

export async function session(db: Db, request: Request) {
  const token = sessionToken(request);
  if (!token) throw new HttpError(401, "Sign in to continue.");
  const active = await db.collection<Row>("BunSessions").findOneAndUpdate(
    { _id: token, ExpiresAt: { $gt: new Date() } },
    { $set: { ExpiresAt: new Date(Date.now() + sessionSeconds * 1000) } },
    { returnDocument: "after" },
  );
  const account = active && await db.collection<Row>("Users").findOne({ _id: active.UserId });
  const user: User | null = account ? { id: String(account._id), email: account.Email } : null;
  if (!user) throw new HttpError(401, "Your session has expired. Sign in again.");
  return { user, refresh(response: Response, secure: boolean) {
    return sessionCookie(response, new Bun.CookieMap(request.headers.get("Cookie") ?? "").get(cookieName)!, secure);
  } };
}

async function credentials(request: Request, registering: boolean) {
  const body = await readObject(request);
  const readEmail = string(registering ? 255 - organizationSuffix.length : 255, { trim: true, required: true });
  const readPassword = string(1024, { required: true });
  const fields = {
    email: {
      column: "email",
      parse: (value: unknown) => {
        const email = readEmail(value);
        return typeof email === "string" && (!registering || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ? email : undefined;
      },
      error: registering ? `Enter a valid email up to ${255 - organizationSuffix.length} characters.` : "Enter your email.",
    },
    password: {
      column: "password",
      parse: (value: unknown) => {
        const password = readPassword(value);
        return typeof password === "string" && (!registering || [...password].length >= 8) ? password : undefined;
      },
      error: registering ? "Enter 8 to 1024 characters." : "Enter your password.",
    },
    ...(registering ? {
      confirmPassword: {
        column: "confirmPassword",
        parse: (value: unknown) => typeof value === "string" && value === body.password ? value : undefined,
        error: "Passwords must match.",
      },
    } : {}),
  };
  const values = parseFields(fields, body, false);
  return { email: String(values.email), password: String(values.password) };
}

async function register(db: Db, request: Request) {
  const { email, password } = await credentials(request, true);
  const hash = await Bun.password.hash(password, "argon2id");
  const userId = crypto.randomUUID();
  const organizationId = crypto.randomUUID();
  // Keep the account inactive until its organization and membership are ready.
  // Compensating cleanup also works with a standalone development MongoDB.
  try {
    await db.collection<Row>("Users").insertOne({ _id: userId, Email: email, Password: hash, Active: false });
    await db.collection<Row>("Organizations").insertOne({ _id: organizationId, Name: email + organizationSuffix });
    await db.collection("UserOrganizations").insertOne({ UserId: userId, OrganizationId: organizationId });
    await db.collection<Row>("Users").updateOne({ _id: userId }, { $set: { Active: true } });
  } catch (error) {
    await db.collection("UserOrganizations").deleteMany({ UserId: userId });
    await db.collection<Row>("Organizations").deleteOne({ _id: organizationId });
    await db.collection<Row>("Users").deleteOne({ _id: userId });
    throw error;
  }
  return json({ message: "Account created. You can now sign in." }, 201);
}

// Keep the verification cost similar for unknown and known accounts.
let dummyHash: Promise<string> | undefined;

async function login(db: Db, request: Request, secure: boolean) {
  const { email, password } = await credentials(request, false);
  const account = await db.collection<Row>("Users").findOne({ Email: email, Active: { $ne: false } }, { collation });
  const user = account ? { id: String(account._id), email: account.Email as string, hash: account.Password as string } : null;
  const invalid = () => new HttpError(401, "Email or password is incorrect.");
  const legacy = user && /^[a-f0-9]{64}$/i.test(user.hash);
  let replacement: string | undefined;
  if (legacy && timingSafeEqual(Buffer.from(sha256(password), "hex"), Buffer.from(user.hash, "hex"))) {
    replacement = await Bun.password.hash(password, "argon2id");
  } else {
    const hash = user?.hash.startsWith("$argon2id$") ? user.hash
      : await (dummyHash ??= Bun.password.hash(randomBytes(32).toString("hex"), "argon2id"));
    const valid = await Bun.password.verify(password, hash);
    if (!valid || !user || !user.hash.startsWith("$argon2id$")) throw invalid();
  }

  const token = randomBytes(32).toString("hex");
  const previousToken = sessionToken(request);
  if (!user) throw invalid();
  if (replacement) {
    await db.collection<Row>("Users").updateOne({ _id: user.id, Password: user.hash }, { $set: { Password: replacement } });
  }
  if (previousToken) await db.collection<Row>("BunSessions").deleteOne({ _id: previousToken });
  await db.collection<Row>("BunSessions").insertOne({
    _id: sha256(token), UserId: user.id, ExpiresAt: new Date(Date.now() + sessionSeconds * 1000),
  });
  return sessionCookie(json({ id: user.id, email: user.email }), token, secure);
}

export async function authRequest(db: Db, request: Request, action: string, secure: boolean) {
  if (action === "session") {
    if (request.method !== "GET") return methodNotAllowed(["GET"]);
    const active = await session(db, request);
    return active.refresh(json(active.user), secure);
  }
  if (!["register", "login", "logout"].includes(action)) notFound();
  if (request.method !== "POST") return methodNotAllowed(["POST"]);
  if (action === "register") return register(db, request);
  if (action === "login") return login(db, request, secure);

  const token = sessionToken(request);
  if (token) await db.collection<Row>("BunSessions").deleteOne({ _id: token });
  return sessionCookie(empty(), "", secure, 0);
}
