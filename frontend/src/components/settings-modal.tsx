import React from "react";
import { useEffect, useState } from "react";
import { LoaderCircle, Save, ShieldCheck, X } from "lucide-react";
import { getErrorMessage, saveApiConfig, validateApiKey, validateOpenAlexEmail } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  AGENT_CONFIG_LABELS,
  DEFAULT_VALIDATION_MAP,
  type AgentConfigKey,
  type ApiConfigForm,
  type ValidationMap,
} from "@/types/api";

const agentKeys = ["coordinator", "modeler", "coder", "writer"] as const;

export function SettingsModal({
  open,
  value,
  onClose,
  onSaved,
}: {
  open: boolean;
  value: ApiConfigForm;
  onClose: () => void;
  onSaved: (config: ApiConfigForm) => void;
}) {
  const [draft, setDraft] = useState<ApiConfigForm>(value);
  const [validation, setValidation] = useState<ValidationMap>(DEFAULT_VALIDATION_MAP);
  const [isSaving, setIsSaving] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setDraft(value);
      setValidation(DEFAULT_VALIDATION_MAP);
      setError("");
    }
  }, [open, value]);

  if (!open) {
    return null;
  }

  const updateAgentField = (
    key: AgentConfigKey,
    field: "apiKey" | "baseUrl" | "modelId",
    nextValue: string,
  ) => {
    setDraft((current) => ({
      ...current,
      [key]: {
        ...current[key],
        [field]: nextValue,
      },
    }));
  };

  const validateAll = async () => {
    setIsValidating(true);
    setError("");
    const nextValidation: ValidationMap = { ...DEFAULT_VALIDATION_MAP };

    try {
      for (const key of agentKeys) {
        const config = draft[key];
        if (!config.modelId.trim()) {
          nextValidation[key] = { valid: false, message: "请填写 Model ID。" };
          continue;
        }
        if (!config.apiKey.trim()) {
          nextValidation[key] = { valid: false, message: "请填写 API Key。" };
          continue;
        }
        nextValidation[key] = await validateApiKey({
          api_key: config.apiKey,
          base_url: config.baseUrl || "https://api.openai.com/v1",
          model_id: config.modelId,
        });
      }

      nextValidation.openalex_email = draft.openalex_email.trim()
        ? await validateOpenAlexEmail(draft.openalex_email.trim())
        : { valid: true, message: "留空时跳过校验。" };
      setValidation(nextValidation);
    } catch (currentError) {
      setError(getErrorMessage(currentError));
    } finally {
      setIsValidating(false);
    }
  };

  const persist = async () => {
    setIsSaving(true);
    setError("");
    try {
      await saveApiConfig(draft);
      onSaved(draft);
      onClose();
    } catch (currentError) {
      setError(getErrorMessage(currentError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
    >
      <DialogContent className="relative isolate thin-scrollbar max-h-[92vh] overflow-y-auto p-6 sm:p-8">
        <div className="sticky top-0 z-30 -mx-6 mb-6 flex items-center justify-between gap-4 border-b bg-white/95 px-6 py-4 shadow-sm backdrop-blur sm:-mx-8 sm:px-8">
          <DialogHeader className="space-y-0">
            <DialogTitle>模型设置</DialogTitle>
          </DialogHeader>
          <Button type="button" onClick={onClose} variant="ghost" size="icon" aria-label="关闭设置">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {agentKeys.map((key) => (
            <Card key={key} className="rounded-lg">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">{AGENT_CONFIG_LABELS[key]}</CardTitle>
                    <CardDescription className="mt-1">支持任意 OpenAI 兼容接口。</CardDescription>
                  </div>
                </div>
                {validation[key].message ? (
                  <Badge variant={validation[key].valid ? "success" : "destructive"}>
                    {validation[key].valid ? "已通过" : "待处理"}
                  </Badge>
                ) : null}
              </CardHeader>

              <CardContent className="space-y-3">
                <label className="block space-y-2">
                  <span className="text-xs font-medium text-slate-600">API Key</span>
                  <Input
                    type="password"
                    value={draft[key].apiKey}
                    onChange={(event) => updateAgentField(key, "apiKey", event.target.value)}
                    placeholder="请输入 API Key"
                  />
                </label>
                <label className="block space-y-2">
                  <span className="text-xs font-medium text-slate-600">Base URL</span>
                  <Input
                    value={draft[key].baseUrl}
                    onChange={(event) => updateAgentField(key, "baseUrl", event.target.value)}
                    placeholder="例如 https://api.example.com/v1"
                  />
                </label>
                <label className="block space-y-2">
                  <span className="text-xs font-medium text-slate-600">Model ID</span>
                  <Input
                    value={draft[key].modelId}
                    onChange={(event) => updateAgentField(key, "modelId", event.target.value)}
                    placeholder="例如 provider/model-id"
                  />
                </label>
                {validation[key].message ? (
                  <p
                    className={
                      validation[key].valid
                        ? "rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs leading-5 text-emerald-700"
                        : "rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-5 text-rose-700"
                    }
                  >
                    {validation[key].message}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="mt-5 rounded-lg">
          <CardHeader className="pb-4">
            <CardTitle className="text-base">文献检索邮箱</CardTitle>
            <CardDescription>可选。用于 OpenAlex 文献检索请求。</CardDescription>
          </CardHeader>
          <CardContent>
            <label className="mt-4 block space-y-2">
              <span className="text-xs font-medium text-slate-600">邮箱地址</span>
              <Input
                value={draft.openalex_email}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    openalex_email: event.target.value,
                  }))
                }
                placeholder="留空时跳过"
              />
            </label>
            {validation.openalex_email.message ? (
              <p
                className={
                  validation.openalex_email.valid
                    ? "mt-3 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs leading-5 text-emerald-700"
                    : "mt-3 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-5 text-rose-700"
                }
              >
                {validation.openalex_email.message}
              </p>
            ) : null}
          </CardContent>
        </Card>

        {error ? (
          <div className="mt-5 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        <Separator className="my-6" />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-3">
            <Button type="button" onClick={validateAll} variant="outline" disabled={isValidating}>
              {isValidating ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <ShieldCheck className="mr-2 h-4 w-4" />}
              {isValidating ? "校验中" : "校验全部"}
            </Button>
            <Button type="button" onClick={onClose} variant="outline">
              取消
            </Button>
          </div>
          <Button onClick={persist} disabled={isSaving}>
            {isSaving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            {isSaving ? "保存中" : "保存设置"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
