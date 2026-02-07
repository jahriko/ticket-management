export const STATUS_OPTIONS = [
  { value: "backlog", label: "Backlog" },
  { value: "todo", label: "Todo" },
  { value: "in_progress", label: "In Progress" },
  { value: "in_review", label: "In Review" },
  { value: "done", label: "Done" },
  { value: "cancelled", label: "Cancelled" },
] as const;

export const PRIORITY_OPTIONS = [
  { value: "none", label: "None" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
] as const;

export type TicketStatus = (typeof STATUS_OPTIONS)[number]["value"];
export type TicketPriority = (typeof PRIORITY_OPTIONS)[number]["value"];

export const statusColor: Record<TicketStatus, string> = {
  backlog:
    "border-slate-300/70 bg-slate-100 text-slate-800 ring-1 ring-inset ring-slate-300/40 dark:border-slate-700/70 dark:bg-slate-900/45 dark:text-slate-200 dark:ring-slate-700/40",
  todo:
    "border-sky-300/70 bg-sky-100 text-sky-800 ring-1 ring-inset ring-sky-300/40 dark:border-sky-700/70 dark:bg-sky-900/40 dark:text-sky-200 dark:ring-sky-700/40",
  in_progress:
    "border-amber-300/70 bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-300/40 dark:border-amber-700/70 dark:bg-amber-900/40 dark:text-amber-200 dark:ring-amber-700/40",
  in_review:
    "border-violet-300/70 bg-violet-100 text-violet-800 ring-1 ring-inset ring-violet-300/40 dark:border-violet-700/70 dark:bg-violet-900/40 dark:text-violet-200 dark:ring-violet-700/40",
  done:
    "border-emerald-300/70 bg-emerald-100 text-emerald-800 ring-1 ring-inset ring-emerald-300/40 dark:border-emerald-700/70 dark:bg-emerald-900/40 dark:text-emerald-200 dark:ring-emerald-700/40",
  cancelled:
    "border-rose-300/70 bg-rose-100 text-rose-800 ring-1 ring-inset ring-rose-300/40 dark:border-rose-700/70 dark:bg-rose-900/40 dark:text-rose-200 dark:ring-rose-700/40",
};

export const priorityColor: Record<TicketPriority, string> = {
  none:
    "border-slate-300/70 bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-300/40 dark:border-slate-700/70 dark:bg-slate-900/45 dark:text-slate-300 dark:ring-slate-700/40",
  low:
    "border-cyan-300/70 bg-cyan-100 text-cyan-800 ring-1 ring-inset ring-cyan-300/40 dark:border-cyan-700/70 dark:bg-cyan-900/40 dark:text-cyan-200 dark:ring-cyan-700/40",
  medium:
    "border-amber-300/70 bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-300/40 dark:border-amber-700/70 dark:bg-amber-900/40 dark:text-amber-200 dark:ring-amber-700/40",
  high:
    "border-orange-300/70 bg-orange-100 text-orange-800 ring-1 ring-inset ring-orange-300/40 dark:border-orange-700/70 dark:bg-orange-900/40 dark:text-orange-200 dark:ring-orange-700/40",
  urgent:
    "border-rose-300/70 bg-rose-100 text-rose-800 ring-1 ring-inset ring-rose-300/40 dark:border-rose-700/70 dark:bg-rose-900/40 dark:text-rose-200 dark:ring-rose-700/40",
};

export const statusLabel = (status: TicketStatus): string => {
  return STATUS_OPTIONS.find((s) => s.value === status)?.label ?? status;
};

export const priorityLabel = (priority: TicketPriority): string => {
  return PRIORITY_OPTIONS.find((p) => p.value === priority)?.label ?? priority;
};
