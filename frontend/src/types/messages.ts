export type AgentType = "CoordinatorAgent" | "ModelerAgent" | "CoderAgent" | "WriterAgent";

export interface BaseMessage {
  id: string;
  created_at?: number | null;
  elapsed_seconds?: number | null;
  msg_type: "system" | "agent" | "user" | "tool";
  content?: string | null;
}

export interface SystemMessage extends BaseMessage {
  msg_type: "system";
  type?: "info" | "warning" | "success" | "error";
}

export interface UserMessage extends BaseMessage {
  msg_type: "user";
}

export interface AgentMessage extends BaseMessage {
  msg_type: "agent";
  agent_type: AgentType;
  sub_title?: string | null;
}

export interface ToolOutputItem {
  res_type: "stdout" | "stderr" | "result" | "error";
  msg?: string;
  format?: string;
  name?: string;
  value?: string;
  traceback?: string;
}

export interface ToolMessage extends BaseMessage {
  msg_type: "tool";
  tool_name: "execute_code" | "search_scholar";
  input?: Record<string, unknown> | null;
  output?: Array<string | ToolOutputItem> | null;
}

export type TaskMessage = SystemMessage | UserMessage | AgentMessage | ToolMessage;

export const AGENT_TITLES: Record<AgentType, string> = {
  CoordinatorAgent: "协调代理",
  ModelerAgent: "建模代理",
  CoderAgent: "代码代理",
  WriterAgent: "写作代理",
};
