import { Building2 } from "lucide-react";
import { useId } from "react";
import type { Organization } from "@/models/Organization";
import { Select } from "../ui/primitives";

export function OrganizationSelect({ organizations, value, onChange }: {
  organizations: Organization[]; value: string; onChange: (organizationId: string) => void;
}) {
  const id = useId();
  return <div className="grid min-w-0 gap-1.5">
    <label htmlFor={id} className="flex items-center gap-1.5 text-xs font-semibold text-[#b9d1c6]"><Building2 size={14} aria-hidden />Organization</label>
    <Select id={id} value={value} className="min-w-0 border-white/20 bg-white/10 text-white [&_option]:bg-card [&_option]:text-foreground"
      onChange={event => onChange(event.target.value)}>
      {!value && <option value="" disabled>Select an organization</option>}
      {organizations.map(organization => <option key={organization.id} value={organization.id}>{organization.name}</option>)}
    </Select>
  </div>;
}
