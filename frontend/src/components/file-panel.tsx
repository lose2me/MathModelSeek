import React from "react";
import { FolderOpen, Package, RefreshCw } from "lucide-react";
import type { TaskFile } from "@/types/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function FilePanel({
  files,
  loading,
  error,
  onRefresh,
  onDownloadAll,
  onOpenFolder,
  onDownloadFile,
}: {
  files: TaskFile[];
  loading: boolean;
  error: string;
  onRefresh: () => void;
  onDownloadAll: () => void;
  onOpenFolder: () => void;
  onDownloadFile: (filename: string) => void;
}) {
  return (
    <Card className="rounded-lg">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="text-base">工作目录与下载</CardTitle>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={onRefresh} variant="outline" disabled={loading}>
            <RefreshCw className="mr-2 h-4 w-4" />
            {loading ? "刷新中" : "刷新"}
          </Button>
          <Button type="button" onClick={onOpenFolder} variant="outline">
            <FolderOpen className="mr-2 h-4 w-4" />
            打开目录
          </Button>
          <Button onClick={onDownloadAll} disabled={!files.length}>
            <Package className="mr-2 h-4 w-4" />
            下载全部
          </Button>
        </div>
      </CardHeader>
      <CardContent>

        {error ? (
          <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        {files.length ? (
          <div className="space-y-3">
            {files.map((file) => (
              <div
                key={file.filename}
                className="flex flex-col gap-3 rounded-md border border-slate-200 bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium text-slate-800">{file.filename}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.18em] text-slate-400">{file.file_type}</p>
                </div>
                <Button type="button" onClick={() => onDownloadFile(file.filename)} variant="outline">
                  下载
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-md border border-dashed border-slate-200 px-5 py-8 text-sm text-slate-500">
            任务执行过程中产生的文件会显示在这里。
          </div>
        )}
      </CardContent>
    </Card>
  );
}
