import React from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AGENT_TITLES, type AgentMessage, type TaskMessage, type ToolMessage } from "@/types/messages";
import { cn } from "@/lib/cn";

function renderToolOutput(message: ToolMessage) {
  if (!message.output?.length) {
    return message.content ?? "工具已执行。";
  }
  return message.output
    .map((item) => {
      if (typeof item === "string") {
        return item;
      }
      if (item.res_type === "error") {
        return [item.name, item.value, item.traceback].filter(Boolean).join("\n");
      }
      return item.msg ?? "";
    })
    .filter(Boolean)
    .join("\n\n");
}

function getTitle(message: TaskMessage) {
  if (message.msg_type === "system") {
    return "系统";
  }
  if (message.msg_type === "user") {
    return "用户输入";
  }
  if (message.msg_type === "agent") {
    return AGENT_TITLES[(message as AgentMessage).agent_type];
  }
  return message.tool_name === "execute_code" ? "代码工具" : "文献检索";
}

function getTone(message: TaskMessage) {
  if (message.msg_type === "system") {
    if (message.type === "success") {
      return "border-emerald-200 bg-emerald-50/85";
    }
    if (message.type === "error") {
      return "border-rose-200 bg-rose-50/85";
    }
    if (message.type === "warning") {
      return "border-amber-200 bg-amber-50/85";
    }
    return "border-slate-200 bg-slate-50/90";
  }
  if (message.msg_type === "user") {
    return "border-primary/20 bg-primary/5";
  }
  if (message.msg_type === "tool") {
    return "border-violet-200 bg-violet-50/70";
  }
  if (message.agent_type === "WriterAgent") {
    return "border-amber-200 bg-amber-50/60";
  }
  if (message.agent_type === "CoderAgent") {
    return "border-cyan-200 bg-cyan-50/70";
  }
  if (message.agent_type === "ModelerAgent") {
    return "border-teal-200 bg-teal-50/70";
  }
  return "border-indigo-200 bg-indigo-50/70";
}

function formatClockTime(timestamp?: number | null) {
  if (!timestamp) {
    return "";
  }
  return new Date(timestamp * 1000).toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function formatElapsed(seconds?: number | null) {
  if (seconds == null) {
    return "";
  }
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainSeconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${remainSeconds.toString().padStart(2, "0")}`;
  }
  return `${minutes.toString().padStart(2, "0")}:${remainSeconds.toString().padStart(2, "0")}`;
}

export function MessageCard({
  message,
  compact = false,
}: {
  message: TaskMessage;
  compact?: boolean;
}) {
  const content = message.msg_type === "tool" ? renderToolOutput(message) : message.content || "暂无内容";
  const clockTime = formatClockTime(message.created_at);
  const elapsed = formatElapsed(message.elapsed_seconds);

  return (
    <Card className={cn("rounded-md border shadow-none", getTone(message))}>
      <CardContent className={cn("space-y-2 px-3 py-2.5", compact ? "px-3 py-2" : "")}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">{getTitle(message)}</p>
            {"sub_title" in message && message.sub_title ? (
              <p className="text-sm font-medium text-slate-700">{message.sub_title}</p>
            ) : null}
            {clockTime || elapsed ? (
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                {clockTime ? <span>时间 {clockTime}</span> : null}
                {elapsed ? <span>耗时 {elapsed}</span> : null}
              </div>
            ) : null}
          </div>
          <Badge variant="secondary">{message.msg_type}</Badge>
        </div>
        <pre className="thin-scrollbar overflow-x-auto whitespace-pre-wrap break-words font-sans text-[13px] leading-5 text-slate-700">
          {content}
        </pre>
      </CardContent>
    </Card>
  );
}
