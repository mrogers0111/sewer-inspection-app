import type { User } from "@/models/User";
import { UserService } from "@/services/UserService";
import { text } from "../forms/EntityForm";
import { UserForm, type UserFormProps } from "./UserForm";

export function UserLoginForm({ onLogin, ...props }: UserFormProps & { onLogin: (user: User) => void }) {
  async function save(form: FormData) {
    const user = await UserService.login({ email: text(form, "email"), password: text(form, "password") });
    onLogin(user);
  }
  return <UserForm {...props} save={save} />;
}
