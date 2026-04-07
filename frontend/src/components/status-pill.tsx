import React from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import type { ServiceCheck } from "@/types/api";

export function StatusPill({
  label,
  status,
}: {
  label: string;
  status: ServiceCheck;
}) {
  const toneClass =
    status.status === "running"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
      : status.status === "error"
        ? "border-rose-200 bg-rose-50 text-rose-700"
        : "border-slate-200 bg-slate-100 text-slate-600";

  const dotClass =
    status.status === "running"
      ? "bg-emerald-500"
      : status.status === "error"
        ? "bg-rose-500"
        : "bg-slate-400";

  return (
    <Badge className={cn("flex shrink-0 items-center gap-2 rounded-md px-2.5 py-1 font-medium", toneClass)} variant="outline">
      <span className={cn("status-dot", dotClass)} />
      <span className="font-medium">{label}</span>
      <span className="truncate text-[11px] opacity-80">{status.message}</span>
    </Badge>
  );
}
