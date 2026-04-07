export type AgentConfigKey = "coordinator" | "modeler" | "coder" | "writer";

export interface AgentConfig {
  apiKey: string;
  baseUrl: string;
  modelId: string;
  provider: string;
}

export interface ApiConfigForm {
  coordinator: AgentConfig;
  modeler: AgentConfig;
  coder: AgentConfig;
  writer: AgentConfig;
  openalex_email: string;
}

export interface ValidationState {
  valid: boolean;
  message: string;
}

export type ValidationMap = Record<AgentConfigKey | "openalex_email", ValidationState>;

export interface ServiceCheck {
  status: "running" | "error" | "unknown";
  message: string;
}

export interface ServiceStatusResponse {
  backend: ServiceCheck;
  redis: ServiceCheck;
}

export interface TaskCreateResponse {
  task_id: string;
  status: string;
}

export interface TaskFile {
  filename: string;
  file_type: string;
}

export interface TaskStatusResponse {
  task_id: string;
  started_at: number | null;
  finished_at: number | null;
  status: "queued" | "running" | "completed" | "failed" | "cancelled" | "unknown";
  can_terminate: boolean;
  error: string | null;
}

export interface SessionSummary {
  task_id: string;
  preview: string;
  message_count: number;
  updated_at: number;
  latest_type: string;
  latest_content: string;
}

export interface ExampleItem {
  id: string;
  source: string;
  title: string;
  description: string;
  tags: string[];
}

export const AGENT_CONFIG_LABELS: Record<AgentConfigKey, string> = {
  coordinator: "协调代理",
  modeler: "建模代理",
  coder: "代码代理",
  writer: "写作代理",
};

export const EMPTY_AGENT_CONFIG: AgentConfig = {
  apiKey: "",
  baseUrl: "",
  modelId: "",
  provider: "",
};

export const DEFAULT_API_CONFIG: ApiConfigForm = {
  coordinator: { ...EMPTY_AGENT_CONFIG },
  modeler: { ...EMPTY_AGENT_CONFIG },
  coder: { ...EMPTY_AGENT_CONFIG },
  writer: { ...EMPTY_AGENT_CONFIG },
  openalex_email: "",
};

export const DEFAULT_VALIDATION_MAP: ValidationMap = {
  coordinator: { valid: false, message: "" },
  modeler: { valid: false, message: "" },
  coder: { valid: false, message: "" },
  writer: { valid: false, message: "" },
  openalex_email: { valid: false, message: "" },
};
