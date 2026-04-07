import * as React from "react";
import { History, Plus, RefreshCw } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useSessions } from "@/hooks/use-sessions";
import { cn } from "@/lib/cn";

function formatTime(timestamp: number) {
  return new Date(timestamp * 1000).toLocaleString("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function SessionSidebar({
  activeTaskId,
  className,
}: {
  activeTaskId?: string;
  className?: string;
}) {
  const navigate = useNavigate();
  const { sessions, loading, error, refresh } = useSessions();

  return (
    <aside
      className={cn(
        "h-[380px] lg:fixed lg:left-0 lg:top-[73px] lg:h-[calc(100vh-73px)] lg:w-[300px]",
        className,
      )}
    >
      <div className="flex h-full flex-col overflow-hidden rounded-none border bg-white shadow-sm">
        <div className="border-b px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="rounded-md bg-slate-100 p-2">
                <History className="h-4 w-4 text-slate-600" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">会话记录</h2>
                <p className="mt-1 text-xs text-slate-500">{loading ? "正在同步历史任务" : `共 ${sessions.length} 个任务`}</p>
              </div>
            </div>
            <Button type="button" variant="ghost" size="icon" onClick={refresh} disabled={loading} aria-label="刷新会话记录">
              <RefreshCw className={cn("h-4 w-4", loading ? "animate-spin" : "")} />
            </Button>
          </div>
        </div>
        <div className="border-b px-4 py-4">
          <Button className="w-full" onClick={() => navigate("/chat")}>
            <Plus className="h-4 w-4" />
            新建任务
          </Button>
        </div>
        <div className="min-h-0 flex-1 px-3 pb-3 pt-3">
          <ScrollArea className="h-full pr-1">
            <div className="space-y-2">
              {error ? <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div> : null}
              {sessions.map((session) => (
                <Link
                  key={session.task_id}
                  to={`/task/${session.task_id}`}
                  className={cn(
                    "block rounded-md border px-3 py-3 text-sm transition-colors hover:bg-slate-50",
                    session.task_id === activeTaskId
                      ? "border-slate-900 bg-slate-100"
                      : "border-slate-200 bg-white",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="line-clamp-2 font-medium text-slate-900">{session.preview}</div>
                    <div className="shrink-0 text-[11px] text-slate-400">{session.message_count}</div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-slate-500">
                    <span className="truncate">{session.task_id}</span>
                    <span className="shrink-0">{formatTime(session.updated_at)}</span>
                  </div>
                </Link>
              ))}
              {!sessions.length && !loading ? (
                <div className="rounded-md border border-dashed border-slate-200 px-3 py-6 text-center text-sm text-slate-500">
                  暂无历史会话
                </div>
              ) : null}
            </div>
          </ScrollArea>
        </div>
      </div>
    </aside>
  );
}
