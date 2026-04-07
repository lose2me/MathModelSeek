import React, { useState } from "react";
import { Settings2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/components/app-header";
import { ExampleDeck } from "@/components/example-deck";
import { SessionSidebar } from "@/components/session-sidebar";
import { SettingsModal } from "@/components/settings-modal";
import { TaskComposer } from "@/components/task-composer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EXAMPLES } from "@/data/examples";
import { getErrorMessage, runExample, saveApiConfig, submitTask } from "@/lib/api";
import { DEFAULT_API_CONFIG, type ApiConfigForm, type ExampleItem } from "@/types/api";

const STORAGE_KEY = "mathmodelseek.api-config";

function loadStoredConfig(): ApiConfigForm {
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return DEFAULT_API_CONFIG;
  }

  try {
    return {
      ...DEFAULT_API_CONFIG,
      ...JSON.parse(raw),
    };
  } catch {
    return DEFAULT_API_CONFIG;
  }
}

export function ChatPage() {
  const navigate = useNavigate();
  const [config, setConfig] = useState<ApiConfigForm>(() => loadStoredConfig());
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [format, setFormat] = useState<"Markdown" | "LaTeX">("Markdown");
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [runningExampleId, setRunningExampleId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const persistConfig = (nextConfig: ApiConfigForm) => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextConfig));
    setConfig(nextConfig);
  };

  const syncConfigBeforeTask = async () => {
    await saveApiConfig(config);
  };

  const handleSubmit = async () => {
    if (!question.trim()) {
      setError("请先输入题目内容。");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await syncConfigBeforeTask();
      const response = await submitTask({
        ques_all: question.trim(),
        format_output: format,
        files,
      });
      navigate(`/task/${response.task_id}`);
    } catch (currentError) {
      setError(getErrorMessage(currentError));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRunExample = async (example: ExampleItem) => {
    setRunningExampleId(example.id);
    setError("");
    try {
      await syncConfigBeforeTask();
      const response = await runExample(example.id, example.source);
      navigate(`/task/${response.task_id}`);
    } catch (currentError) {
      setError(getErrorMessage(currentError));
    } finally {
      setRunningExampleId(null);
    }
  };

  return (
    <>
      <AppHeader />
      <main className="pb-6 pt-[89px] lg:pr-8">
        <div className="flex w-full flex-col gap-6 lg:flex-row lg:items-start">
          <SessionSidebar className="mx-4 sm:mx-6 lg:mx-0" />

          <div className="min-w-0 flex-1 space-y-6 px-4 sm:px-6 lg:ml-[324px] lg:px-0">
            <Card className="rounded-lg">
              <CardHeader className="flex flex-col gap-4 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <CardTitle>模型配置</CardTitle>
                </div>
                <Button onClick={() => setIsSettingsOpen(true)} className="shrink-0 sm:ml-auto">
                  <Settings2 className="h-4 w-4" />
                  模型设置
                </Button>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-md border border-slate-200 p-4">
                  <div className="text-xs text-slate-500">协调代理</div>
                  <div className="mt-2 text-sm font-medium text-slate-900">{config.coordinator.modelId || "未设置"}</div>
                </div>
                <div className="rounded-md border border-slate-200 p-4">
                  <div className="text-xs text-slate-500">建模代理</div>
                  <div className="mt-2 text-sm font-medium text-slate-900">{config.modeler.modelId || "未设置"}</div>
                </div>
                <div className="rounded-md border border-slate-200 p-4">
                  <div className="text-xs text-slate-500">代码代理</div>
                  <div className="mt-2 text-sm font-medium text-slate-900">{config.coder.modelId || "未设置"}</div>
                </div>
                <div className="rounded-md border border-slate-200 p-4">
                  <div className="text-xs text-slate-500">写作代理</div>
                  <div className="mt-2 text-sm font-medium text-slate-900">{config.writer.modelId || "未设置"}</div>
                </div>
              </CardContent>
            </Card>

            <TaskComposer
              question={question}
              format={format}
              files={files}
              submitting={submitting}
              error={error}
              onQuestionChange={setQuestion}
              onFormatChange={setFormat}
              onPickFiles={(picked) => setFiles(picked ? Array.from(picked) : [])}
              onRemoveFile={(index) =>
                setFiles((current) => current.filter((_, currentIndex) => currentIndex !== index))
              }
              onClear={() => {
                setQuestion("");
                setFiles([]);
                setError("");
              }}
              onSubmit={handleSubmit}
            />

            <Card className="rounded-lg">
              <CardHeader>
                <CardTitle className="text-base">示例测试</CardTitle>
              </CardHeader>
              <CardContent>
                <ExampleDeck examples={EXAMPLES} busyId={runningExampleId} onRun={handleRunExample} />
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <SettingsModal
        open={isSettingsOpen}
        value={config}
        onClose={() => setIsSettingsOpen(false)}
        onSaved={persistConfig}
      />
    </>
  );
}
