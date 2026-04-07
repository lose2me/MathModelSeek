import React from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ExampleItem } from "@/types/api";

export function ExampleDeck({
  examples,
  busyId,
  onRun,
}: {
  examples: ExampleItem[];
  busyId: string | null;
  onRun: (example: ExampleItem) => void | Promise<void>;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {examples.map((example) => (
        <Card key={example.id} className="rounded-lg">
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {example.tags.map((tag) => (
                <span key={tag} className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-700">
                  {tag}
                </span>
              ))}
            </div>
            <div className="space-y-1">
              <div className="text-xs text-slate-400">{example.source}</div>
              <CardTitle className="text-base">{example.title}</CardTitle>
              <CardDescription>{example.description}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-400">直接创建任务并进入执行页</p>
            <Button onClick={() => onRun(example)} disabled={busyId === example.id}>
              {busyId === example.id ? "启动中" : "运行示例"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
