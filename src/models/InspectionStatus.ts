export const statuses = ["Unattempted", "Completed", "Incomplete", "Canceled"] as const;

// Match the slate, emerald, amber, and rose status badges.
const statusMapColors = ["#64748b", "#059669", "#d97706", "#e11d48"] as const;
export const inspectionStatusColor = (value: number) => statusMapColors[value] ?? "#64748b";
