import { UserService } from "@/services/UserService";
import { text } from "../forms/EntityForm";
import { UserForm, type UserFormProps } from "./UserForm";

export function UserRegisterForm({ onRegistered, ...props }: UserFormProps & { onRegistered: () => void }) {
  async function save(form: FormData) {
    await UserService.register({ email: text(form, "email"), password: text(form, "password"), confirmPassword: text(form, "confirmPassword") });
    onRegistered();
  }
  return <UserForm {...props} registering save={save} />;
}
