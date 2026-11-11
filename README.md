# Sewer Inspection

A React and shadcn inspection workspace served by Bun, with MongoDB for accounts, organizations, projects, assets, and inspection history.

## Run locally

Install Bun 1.3.10 or newer and start MongoDB. Copy `.env.example` to `.env` and set `MONGODB_URI`. URL-encode special characters in credentials. Keep development credentials in `.env`, which is ignored by Git.

`MONGODB_DATABASE` selects the application database. If omitted, the database in the URI is used, falling back to `sewer_inspection_app` when the URI has no database. For an admin user authenticating against `admin`, include `?authSource=admin` if you add an application database to the URI path.

```sh
bun install
bun run db/setup.ts init
bun dev
```

Open http://localhost:3000. Register to create an account and an organization, then sign in. New accounts start with their own organization. Existing users see the organizations they already belong to.

The server creates required indexes on startup; the setup command can also create them ahead of time. `init` and `migrate` both ensure indexes exist without resetting data. Standalone development servers and replica sets are supported.

## Data storage

Application collections are `Users`, `Organizations`, `UserOrganizations`, `Projects`, `Segments`, `Manholes`, `SegmentRecords`, `Jettings`, and `BunSessions`. UUID account/organization IDs and numeric resource IDs are stored in `_id`. `Counters` allocates numeric IDs atomically. API response shapes remain unchanged.

Unique indexes enforce email, organization name, membership, and per-project manhole identifiers. Email and name comparisons ignore case and accents. Inspection lengths are stored as exact decimal strings, and inspection dates preserve the entered local wall-clock time. Sessions store hashed tokens and BSON expiry dates; a TTL index removes expired sessions, while each request independently checks expiry.

MongoDB has no foreign-key cascades. The API validates each ancestor against organization membership and explicitly removes descendants when deleting a resource. Multi-document writes use standalone-compatible operations, not transactions: interrupted registration is cleaned up on error, and an account is activated only after its organization and membership are ready. A process crash or concurrent deletion can leave inaccessible orphan documents that require cleanup.

This conversion does not import an existing MariaDB database. SQL setup scripts have been replaced by MongoDB index setup. A legacy data import must map SQL `Id` values to `_id`, retain parent IDs, store decimal/date values as strings, and initialize each `Counters.value` to at least its collection's highest numeric ID before writes resume. Existing SHA-256 password hashes are still accepted and upgraded to Argon2id after successful login. Users must sign in again; SQL sessions are not imported.

## Production

Serve the app over HTTPS and set `PUBLIC_ORIGIN` to its external origin behind a reverse proxy. `HOST` and `PORT` control the listen address. Use a MongoDB application user with read/write and index creation permissions on the selected database.

## Checks

```sh
bun run typecheck
bun test
bun run build
```

To include integration tests, set `TEST_MONGODB_URI` and `TEST_MONGODB_DATABASE` in your environment. The database name must begin with `test_` or `qa_` and differ from the application database. Tests create indexes and tagged fixtures, then remove their fixtures without dropping the database. Use a separate disposable database. Integration tests are skipped when `TEST_MONGODB_URI` is unset.
