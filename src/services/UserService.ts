import type { User, LoginInput, RegisterInput, RegistrationResult } from "../models/User";
import { api } from "../lib/api";

export const UserService = {
  getCurrentUser(signal?: AbortSignal): Promise<User> {
    return api("/auth/session", { signal });
  },
  register(data: RegisterInput, signal?: AbortSignal): Promise<RegistrationResult> {
    return api("/auth/register", { method: "POST", data, authForm: true, signal });
  },
  login(data: LoginInput, signal?: AbortSignal): Promise<User> {
    return api("/auth/login", { method: "POST", data, authForm: true, signal });
  },
  logout(signal?: AbortSignal): Promise<void> {
    return api("/auth/logout", { method: "POST", signal });
  },
};
