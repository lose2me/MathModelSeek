import * as React from "react";
import { StatusPill } from "@/components/status-pill";
import { useServiceStatus } from "@/hooks/use-service-status";

export function ServiceStatusInline() {
  const { status } = useServiceStatus();

  return (
    <div className="flex min-w-0 flex-nowrap justify-end gap-2 overflow-x-auto">
      <StatusPill label="后端" status={status.backend} />
      <StatusPill label="消息" status={status.redis} />
    </div>
  );
}
