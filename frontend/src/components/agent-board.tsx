import React from "react";
import { useState } from "react";
import { Braces, Compass, FileText, FlaskConical, Wrench } from "lucide-react";
import { MessageCard } from "@/components/message-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TaskMessage } from "@/types/messages";

type BoardTab = "coordinator" | "modeler" | "coder" | "writer" | "tool";

const tabs: Array<{
  key: BoardTab;
  label: string;
  icon: typeof Compass;
}> = [
  { key: "coordinator", label: "协调", icon: Compass },
  { key: "modeler", label: "建模", icon: FlaskConical },
  { key: "coder", label: "代码", icon: Braces },
  { key: "writer", label: "论文", icon: FileText },
  { key: "tool", label: "工具", icon: Wrench },
];

export function AgentBoard({
  messages,
  writerSequence,
}: {
  messages: TaskMessage[];
  writerSequence: string[];
}) {
  const [activeTab, setActiveTab] = useState<BoardTab>("coordinator");

  const coordinatorMessages = messages.filter(
    (message) => message.msg_type === "agent" && message.agent_type === "CoordinatorAgent" && message.content,
  );
  const modelerMessages = messages.filter(
    (message) => message.msg_type === "agent" && message.agent_type === "ModelerAgent" && message.content,
  );
  const coderMessages = messages.filter(
    (message) => message.msg_type === "agent" && message.agent_type === "CoderAgent" && message.content,
  );
  const writerMessages = messages.filter(
    (message) => message.msg_type === "agent" && message.agent_type === "WriterAgent" && message.content,
  );
  const toolMessages = messages.filter((message) => message.msg_type === "tool");

  const messageMap: Record<BoardTab, TaskMessage[]> = {
    coordinator: coordinatorMessages,
    modeler: modelerMessages,
    coder: coderMessages,
    writer: writerMessages,
    tool: toolMessages,
  };

  const groupedWriterSections = writerSequence
    .map((title) => ({
      title,
      messages: writerMessages.filter(
        (message) => message.msg_type === "agent" && message.agent_type === "WriterAgent" && message.sub_title === title,
      ),
    }))
    .filter((section) => section.messages.length > 0);

  const looseWriterMessages = writerMessages.filter(
    (message) =>
      message.msg_type === "agent" &&
      message.agent_type === "WriterAgent" &&
      (!message.sub_title || !writerSequence.includes(message.sub_title)),
  );

  return (
    <Card className="min-h-[640px] rounded-lg">
      <CardHeader className="space-y-4">
        <CardTitle className="text-base">代理输出</CardTitle>
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as BoardTab)}>
          <TabsList className="h-auto flex-wrap">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const count = messageMap[tab.key].length;
              return (
                <TabsTrigger key={tab.key} value={tab.key} className="gap-2">
                  <Icon className="h-4 w-4" />
                  {tab.label}
                  <span className="text-[11px] text-slate-400">{count}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent className="h-[calc(100%-110px)]">
        <ScrollArea className="h-[520px] pr-1">
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as BoardTab)}>
            <TabsContent value="writer" className="space-y-4">
              {groupedWriterSections.map((section) => (
                <Card key={section.title} className="rounded-lg">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">论文章节</p>
                        <h4 className="text-base font-semibold text-slate-900">{section.title}</h4>
                      </div>
                      <span className="text-[11px] text-slate-500">{section.messages.length} 条</span>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {section.messages.map((message) => (
                      <MessageCard key={message.id} message={message} compact />
                    ))}
                  </CardContent>
                </Card>
              ))}
              {looseWriterMessages.map((message) => (
                <MessageCard key={message.id} message={message} compact />
              ))}
              {!writerMessages.length ? (
                <div className="rounded-md border border-dashed border-slate-200 px-5 py-8 text-sm text-slate-500">
                  暂无论文生成内容。
                </div>
              ) : null}
            </TabsContent>

            {(["coordinator", "modeler", "coder", "tool"] as BoardTab[]).map((tabValue) => (
              <TabsContent key={tabValue} value={tabValue} className="space-y-3">
                {messageMap[tabValue].length ? (
                  messageMap[tabValue].map((message) => <MessageCard key={message.id} message={message} compact />)
                ) : (
                  <div className="rounded-md border border-dashed border-slate-200 px-5 py-8 text-sm text-slate-500">
                    当前标签暂无内容。
                  </div>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
