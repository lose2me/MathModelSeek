import React from "react";
import { RefreshCw } from "lucide-react";
import { StatusPill } from "@/components/status-pill";
import { useServiceStatus } from "@/hooks/use-service-status";

export function ServiceStatusPanel() {
  const { status, loading, error, updatedAt, refresh } = useServiceStatus();

  return (
    <section className="section-shell relative overflow-hidden p-5">
      <div className="absolute inset-y-0 right-0 w-40 bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.16),transparent_72%)]" />
      <div className="relative flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-primary/70">服务状态</p>
            <h3 className="mt-2 text-lg font-semibold text-slate-900">运行依赖检查</h3>
          </div>
          <button type="button" onClick={refresh} className="ghost-button self-start" disabled={loading}>
            <RefreshCw className="mr-2 h-4 w-4" />
            {loading ? "检测中" : "立即刷新"}
          </button>
        </div>
        <div className="flex flex-col gap-3">
          <StatusPill label="后端服务" status={status.backend} />
          <StatusPill label="消息通道" status={status.redis} />
        </div>
        <div className="text-xs text-slate-500">
          {error
            ? `状态获取失败：${error}`
            : updatedAt
              ? `最近更新：${updatedAt.toLocaleTimeString("zh-CN", { hour12: false })}`
              : "等待首次检测"}
        </div>
      </div>
    </section>
  );
}
