import axios from "axios";
import type { AxiosError } from "axios";
import type {
  ApiConfigForm,
  SessionSummary,
  ServiceStatusResponse,
  TaskCreateResponse,
  TaskFile,
  TaskStatusResponse,
} from "@/types/api";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000,
});

export function getErrorMessage(error: unknown) {
  const axiosError = error as AxiosError<{ detail?: string }>;
  return (
    axiosError.response?.data?.detail ||
    axiosError.message ||
    "请求失败，请稍后重试。"
  );
}

export async function saveApiConfig(payload: ApiConfigForm) {
  const { data } = await api.post<{ success: boolean; message: string }>("/save-api-config", payload);
  return data;
}

export async function validateApiKey(payload: {
  api_key: string;
  base_url?: string;
  model_id: string;
}) {
  const { data } = await api.post<{ valid: boolean; message: string }>("/validate-api-key", payload);
  return data;
}

export async function validateOpenAlexEmail(email: string) {
  const { data } = await api.post<{ valid: boolean; message: string }>("/validate-openalex-email", { email });
  return data;
}

export async function fetchServiceStatus() {
  const { data } = await api.get<ServiceStatusResponse>("/status");
  return data;
}

export async function fetchSessions() {
  const { data } = await api.get<{ sessions: SessionSummary[] }>("/sessions");
  return data.sessions ?? [];
}

export async function deleteSession(taskId: string) {
  const { data } = await api.delete<{ success: boolean; message: string }>(`/sessions/${taskId}`);
  return data;
}

export async function fetchTaskStatus(taskId: string) {
  const { data } = await api.get<TaskStatusResponse>(`/tasks/${taskId}/status`);
  return data;
}

export async function terminateTask(taskId: string) {
  const { data } = await api.post<{ success: boolean; message: string }>(`/tasks/${taskId}/terminate`);
  return data;
}

export async function runExample(exampleId: string, source: string) {
  const { data } = await api.post<TaskCreateResponse>("/example", {
    example_id: exampleId,
    source,
  });
  return data;
}

export async function submitTask(params: {
  ques_all: string;
  format_output: "Markdown" | "LaTeX";
  comp_template?: "CHINA";
  files: File[];
}) {
  const formData = new FormData();
  formData.append("ques_all", params.ques_all);
  formData.append("comp_template", params.comp_template ?? "CHINA");
  formData.append("format_output", params.format_output);
  params.files.forEach((file) => formData.append("files", file));

  const { data } = await api.post<TaskCreateResponse>("/modeling", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 30000,
  });
  return data;
}

export async function fetchWriterSequence() {
  const { data } = await api.get<string[]>("/writer_seque");
  return Array.isArray(data) ? data : [];
}

export async function fetchFiles(taskId: string) {
  const { data } = await api.get<{ files?: TaskFile[] } | TaskFile[]>("/files", {
    params: { task_id: taskId },
  });
  if (Array.isArray(data)) {
    return data;
  }
  return data.files ?? [];
}

function resolveDownloadUrl(downloadUrl: string) {
  if (/^https?:\/\//.test(downloadUrl)) {
    return downloadUrl;
  }
  return new URL(downloadUrl, import.meta.env.VITE_API_BASE_URL).toString();
}

export async function fetchFileDownloadUrl(taskId: string, filename: string) {
  const { data } = await api.get<{ download_url: string }>("/download_url", {
    params: { task_id: taskId, filename },
  });
  return resolveDownloadUrl(data.download_url);
}

export async function fetchAllFilesDownloadUrl(taskId: string) {
  const { data } = await api.get<{ download_url: string }>("/download_all_url", {
    params: { task_id: taskId },
  });
  return resolveDownloadUrl(data.download_url);
}

export async function openTaskFolder(taskId: string) {
  const { data } = await api.get<{ message: string }>("/open_folder", {
    params: { task_id: taskId },
  });
  return data;
}
