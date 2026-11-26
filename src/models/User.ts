export type User = { id: string; email: string };
export type LoginInput = { email: string; password: string };
export type RegisterInput = LoginInput & { confirmPassword: string };
export type RegistrationResult = { message: string };
