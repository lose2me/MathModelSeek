import React from "react";
import { FileText, ListRestart, Paperclip, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function TaskComposer({
  question,
  format,
  files,
  submitting,
  error,
  onQuestionChange,
  onFormatChange,
  onPickFiles,
  onRemoveFile,
  onClear,
  onSubmit,
}: {
  question: string;
  format: "Markdown" | "LaTeX";
  files: File[];
  submitting: boolean;
  error: string;
  onQuestionChange: (value: string) => void;
  onFormatChange: (value: "Markdown" | "LaTeX") => void;
  onPickFiles: (files: FileList | null) => void;
  onRemoveFile: (index: number) => void;
  onClear: () => void;
  onSubmit: () => void;
}) {
  return (
    <Card className="rounded-lg">
      <CardHeader>
        <CardTitle>任务输入</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">题目内容</span>
          <Textarea
            className="min-h-[220px] resize-y"
            value={question}
            onChange={(event) => onQuestionChange(event.target.value)}
            placeholder="请输入完整的题目背景、问题描述和约束条件。"
          />
        </label>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.82fr)]">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">输出格式</span>
            <Select
              value={format}
              onChange={(event) => onFormatChange(event.target.value as "Markdown" | "LaTeX")}
            >
              <option value="Markdown">Markdown</option>
              <option value="LaTeX">LaTeX</option>
            </Select>
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">数据文件</span>
            <div className="flex flex-col gap-3 rounded-md border border-dashed border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-3 text-sm text-slate-600">
                <Paperclip className="h-4 w-4 text-primary" />
                <span>支持多文件上传，提交时会一并发送到工作目录。</span>
              </div>
              <input
                type="file"
                multiple
                onChange={(event) => onPickFiles(event.target.files)}
                className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-full file:border-0 file:bg-primary/10 file:px-4 file:py-2 file:text-sm file:font-medium file:text-primary hover:file:bg-primary/15"
              />
              {files.length ? (
                <div className="flex flex-wrap gap-2">
                  {files.map((file, index) => (
                    <Button
                      key={`${file.name}-${file.size}-${index}`}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onRemoveFile(index)}
                      className="justify-start"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {file.name}
                    </Button>
                  ))}
                </div>
              ) : null}
            </div>
          </label>
        </div>

        {error ? (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-3">
            <Button type="button" onClick={onClear} variant="outline">
              <ListRestart className="mr-2 h-4 w-4" />
              清空内容
            </Button>
          </div>
          <Button onClick={onSubmit} disabled={submitting}>
            <SendHorizontal className="mr-2 h-4 w-4" />
            {submitting ? "提交中" : "提交任务"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
