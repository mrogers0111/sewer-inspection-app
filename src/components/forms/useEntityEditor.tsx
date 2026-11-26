import { useState, type ReactNode } from "react";
import type { EntityFormProps } from "./EntityForm";
import { DeleteDialog } from "./DeleteDialog";

type Action<T> = { type: "edit"; row?: T; trigger: HTMLElement | null }
  | { type: "delete"; row: T; trigger: HTMLElement | null };

export function useEntityEditor<T>({ form, remove, deleteTitle, deleteDescription, onSaved, onDeleted = onSaved }: {
  form: (props: EntityFormProps<T>) => ReactNode; remove: (row: T) => Promise<void>;
  deleteTitle: (row: T) => string; deleteDescription: string; onSaved: () => void; onDeleted?: () => void;
}) {
  const [action, setAction] = useState<Action<T>>();
  const close = () => setAction(undefined);
  return {
    edit: (trigger: HTMLElement | null, row?: T) => setAction({ type: "edit", row, trigger }),
    remove: (trigger: HTMLElement | null, row: T) => setAction({ type: "delete", row, trigger }),
    modal: action?.type === "edit" ? form({ initial: action.row, trigger: action.trigger, onSaved, onClose: close })
      : action?.type === "delete" ? <DeleteDialog title={deleteTitle(action.row)} description={deleteDescription}
          trigger={action.trigger} remove={() => remove(action.row)} onSaved={onDeleted} onClose={close} /> : null,
  };
}
