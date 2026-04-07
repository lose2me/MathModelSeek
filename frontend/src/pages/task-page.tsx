import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, Clock3, Download, MessagesSquare, RadioTower, Trash2 } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AgentBoard } from "@/components/agent-board";
import { AppHeader } from "@/components/app-header";
import { FilePanel } from "@/components/file-panel";
import { MessageCard } from "@/components/message-card";
import { SessionSidebar } from "@/components/session-sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  deleteSession,
  fetchAllFilesDownloadUrl,
  fetchFileDownloadUrl,
  fetchFiles,
  fetchTaskStatus,
  fetchWriterSequence,
  getErrorMessage,
  openTaskFolder,
  terminateTask,
} from "@/lib/api";
import { useTaskStream } from "@/hooks/use-task-stream";
import type { TaskFile, TaskStatusResponse } from "@/types/api";
import type { TaskMessage } from "@/types/messages";

function openExternal(url: string) {
  window.open(url, "_blank", "noopener,noreferrer");
}

function downloadJson(messages: TaskMessage[], taskId: string) {
  const blob = new Blob([JSON.stringify(messages, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${taskId}-messages.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function formatDuration(totalSeconds: number) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  if (hours > 0) {
    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

export function TaskPage() {
  const navigate = useNavigate();
  const { taskId } = useParams<{ taskId: string }>();
  const { messages, connectionState, connectionNote } = useTaskStream(taskId);
  const [files, setFiles] = useState<TaskFile[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [filesError, setFilesError] = useState("");
  const [taskStatus, setTaskStatus] = useState<TaskStatusResponse | null>(null);
  const [terminating, setTerminating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [writerSequence, setWriterSequence] = useState<string[]>([]);
  const [runningFor, setRunningFor] = useState("00:00");

  useEffect(() => {
    const startedAt = taskStatus?.started_at;
    if (!startedAt) {
      setRunningFor("00:00");
      return;
    }

    const updateDuration = () => {
      const endAt = taskStatus?.finished_at ?? Date.now() / 1000;
      setRunningFor(formatDuration(endAt - startedAt));
    };

    updateDuration();
    if (taskStatus?.finished_at) {
      return;
    }

    const timer = window.setInterval(() => {
      updateDuration();
    }, 1000);

    return () => window.clearInterval(timer);
  }, [taskStatus?.finished_at, taskStatus?.started_at]);

  useEffect(() => {
    if (!taskId) {
      return;
    }

    const loadSupportingData = async () => {
      try {
        const [nextWriterSequence, nextFiles, nextTaskStatus] = await Promise.all([
          fetchWriterSequence(),
          fetchFiles(taskId),
          fetchTaskStatus(taskId),
        ]);
        setWriterSequence(nextWriterSequence);
        setFiles(nextFiles);
        setTaskStatus(nextTaskStatus);
        setFilesError("");
      } catch (currentError) {
        setFilesError(getErrorMessage(currentError));
      }
    };

    loadSupportingData();
    const interval = window.setInterval(loadSupportingData, 5000);
    return () => window.clearInterval(interval);
  }, [taskId]);

  const statusLabel = useMemo(() => {
    if (!taskStatus) {
      return "未知";
    }
    if (taskStatus.status === "running") {
      return "运行中";
    }
    if (taskStatus.status === "queued") {
      return "排队中";
    }
    if (taskStatus.status === "completed") {
      return "已完成";
    }
    if (taskStatus.status === "cancelled") {
      return "已终止";
    }
    if (taskStatus.status === "failed") {
      return "失败";
    }
    return "未知";
  }, [taskStatus]);

  const refreshFiles = async () => {
    if (!taskId) {
      return;
    }
    setFilesLoading(true);
    try {
      const nextFiles = await fetchFiles(taskId);
      setFiles(nextFiles);
      setFilesError("");
    } catch (currentError) {
      setFilesError(getErrorMessage(currentError));
    } finally {
      setFilesLoading(false);
    }
  };

  const handleDownloadAll = async () => {
    if (!taskId) {
      return;
    }
    try {
      const url = await fetchAllFilesDownloadUrl(taskId);
      openExternal(url);
    } catch (currentError) {
      setFilesError(getErrorMessage(currentError));
    }
  };

  const handleDownloadFile = async (filename: string) => {
    if (!taskId) {
      return;
    }
    try {
      const url = await fetchFileDownloadUrl(taskId, filename);
      openExternal(url);
    } catch (currentError) {
      setFilesError(getErrorMessage(currentError));
    }
  };

  const handleOpenFolder = async () => {
    if (!taskId) {
      return;
    }
    try {
      await openTaskFolder(taskId);
    } catch (currentError) {
      setFilesError(getErrorMessage(currentError));
    }
  };

  const handleDelete = async () => {
    if (!taskId) {
      return;
    }
    setDeleting(true);
    try {
      await deleteSession(taskId);
      setDeleteDialogOpen(false);
      navigate("/chat");
    } catch (currentError) {
      setFilesError(getErrorMessage(currentError));
    } finally {
      setDeleting(false);
    }
  };

  const handleTerminate = async () => {
    if (!taskId) {
      return;
    }
    setTerminating(true);
    try {
      await terminateTask(taskId);
      const nextTaskStatus = await fetchTaskStatus(taskId);
      setTaskStatus(nextTaskStatus);
      setFilesError("");
    } catch (currentError) {
      setFilesError(getErrorMessage(currentError));
    } finally {
      setTerminating(false);
    }
  };

  const timelineMessages = messages.filter(
    (message) =>
      message.msg_type === "system" ||
      message.msg_type === "user" ||
      (message.msg_type === "agent" && message.agent_type === "CoderAgent" && message.content) ||
      message.msg_type === "tool",
  );

  return (
    <>
      <AppHeader />
      <main className="pb-6 pt-[89px] lg:pr-8">
        <div className="flex w-full flex-col gap-6 lg:flex-row lg:items-start">
          <SessionSidebar activeTaskId={taskId} className="mx-4 sm:mx-6 lg:mx-0" />

          <div className="min-w-0 flex-1 space-y-6 px-4 sm:px-6 lg:ml-[324px] lg:px-0">
            <Card className="rounded-lg">
              <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-2">
                  <Link to="/chat" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-900">
                    <ArrowLeft className="h-4 w-4" />
                    返回任务台
                  </Link>
                  <CardTitle>任务 {taskId}</CardTitle>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => taskId && downloadJson(messages, taskId)}>
                    <Download className="h-4 w-4" />
                    下载消息
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="border-slate-200"
                    onClick={() => setDeleteDialogOpen(true)}
                    disabled={!taskId || deleting || taskStatus?.status === "running" || taskStatus?.status === "queued"}
                  >
                    <Trash2 className="h-4 w-4" />
                    删除任务
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="border-amber-200 text-amber-700 hover:bg-amber-50"
                    onClick={handleTerminate}
                    disabled={!taskId || terminating || !taskStatus?.can_terminate}
                  >
                    <AlertTriangle className="h-4 w-4" />
                    {terminating ? "终止中" : "立即终止"}
                  </Button>
                  <Button onClick={handleDownloadAll} disabled={!files.length}>
                    下载全部文件
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-md border border-slate-200 p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Clock3 className="h-4 w-4" />
                    运行时长
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-slate-900">{runningFor}</div>
                </div>
                <div className="rounded-md border border-slate-200 p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <RadioTower className="h-4 w-4" />
                    任务状态
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-slate-900">{statusLabel}</div>
                  <div className="mt-1 text-xs text-slate-500">{taskStatus?.error || connectionNote || connectionState}</div>
                </div>
                <div className="rounded-md border border-slate-200 p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <MessagesSquare className="h-4 w-4" />
                    消息数量
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-slate-900">{messages.length}</div>
                </div>
                <div className="rounded-md border border-slate-200 p-4">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Download className="h-4 w-4" />
                    产出文件
                  </div>
                  <div className="mt-2 text-2xl font-semibold text-slate-900">{files.length}</div>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6 xl:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)]">
              <Card className="min-h-[640px] rounded-lg">
                <CardHeader className="pb-4">
                  <CardTitle className="text-base">执行动态</CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[560px] space-y-3 pr-1">
                    <div className="space-y-3">
                      {timelineMessages.length ? (
                        timelineMessages.map((message) => <MessageCard key={message.id} message={message} />)
                      ) : (
                        <div className="rounded-md border border-dashed border-slate-200 px-5 py-8 text-sm text-slate-500">
                          等待任务消息到达。
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>

              <AgentBoard messages={messages} writerSequence={writerSequence} />
            </div>

            <FilePanel
              files={files}
              loading={filesLoading}
              error={filesError}
              onRefresh={refreshFiles}
              onDownloadAll={handleDownloadAll}
              onOpenFolder={handleOpenFolder}
              onDownloadFile={handleDownloadFile}
            />
          </div>
        </div>
      </main>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-md rounded-lg p-6">
          <DialogHeader>
            <DialogTitle>删除任务</DialogTitle>
            <DialogDescription>会删除当前任务的消息记录和工作目录，删除后无法恢复。</DialogDescription>
          </DialogHeader>
          <div className="mt-6 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>
              取消
            </Button>
            <Button type="button" className="bg-rose-600 hover:bg-rose-700" onClick={handleDelete} disabled={deleting}>
              {deleting ? "删除中" : "确认删除"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
