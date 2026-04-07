import React from "react";
import { useEffect, useState } from "react";
import { LoaderCircle, Save, ShieldCheck, X } from "lucide-react";
import { getErrorMessage, saveApiConfig, validateApiKey, validateOpenAlexEmail } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  AGENT_CONFIG_LABELS,
  DEFAULT_VALIDATION_MAP,
  type AgentConfigKey,
  type ApiConfigForm,
  type ValidationState,
  type ValidationMap,
} from "@/types/api";

const agentKeys = ["coordinator", "modeler", "coder", "writer"] as const;
const DEFAULT_AGENT_VALIDATING_MAP: Record<AgentConfigKey, boolean> = {
  coordinator: false,
  modeler: false,
  coder: false,
  writer: false,
};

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
  const [validatingAgents, setValidatingAgents] = useState<Record<AgentConfigKey, boolean>>(
    DEFAULT_AGENT_VALIDATING_MAP,
  );
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setDraft(value);
      setValidation(DEFAULT_VALIDATION_MAP);
      setValidatingAgents(DEFAULT_AGENT_VALIDATING_MAP);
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
    setValidation((current) => ({
      ...current,
      [key]: { ...DEFAULT_VALIDATION_MAP[key] },
    }));
  };

  const validateAgentConfig = async (key: AgentConfigKey): Promise<ValidationState> => {
    const config = draft[key];
    if (!config.modelId.trim()) {
      return { valid: false, message: "请填写 Model ID。" };
    }
    if (!config.apiKey.trim()) {
      return { valid: false, message: "请填写 API Key。" };
    }

    return validateApiKey({
      api_key: config.apiKey,
      base_url: config.baseUrl || "https://api.openai.com/v1",
      model_id: config.modelId,
    });
  };

  const validateAgent = async (key: AgentConfigKey) => {
    setValidatingAgents((current) => ({
      ...current,
      [key]: true,
    }));
    setError("");

    try {
      const result = await validateAgentConfig(key);
      setValidation((current) => ({
        ...current,
        [key]: result,
      }));
    } catch (currentError) {
      setError(getErrorMessage(currentError));
    } finally {
      setValidatingAgents((current) => ({
        ...current,
        [key]: false,
      }));
    }
  };

  const validateAll = async () => {
    setIsValidating(true);
    setError("");
    const nextValidation: ValidationMap = { ...DEFAULT_VALIDATION_MAP };

    try {
      for (const key of agentKeys) {
        nextValidation[key] = await validateAgentConfig(key);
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
      <DialogContent className="relative isolate flex max-h-[92vh] flex-col overflow-hidden p-0">
        <div className="flex items-center justify-between gap-4 border-b bg-white px-6 py-5 shadow-[0_10px_24px_-20px_rgba(15,23,42,0.45)] sm:px-8 sm:py-6">
          <DialogHeader className="space-y-0">
            <DialogTitle>模型设置</DialogTitle>
          </DialogHeader>
          <Button
            type="button"
            onClick={onClose}
            variant="ghost"
            size="icon"
            className="h-10 w-10 rounded-full border border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            aria-label="关闭设置"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="thin-scrollbar flex-1 overflow-y-auto px-6 py-6 sm:px-8 sm:py-8">
          <div className="grid gap-5 lg:grid-cols-2">
            {agentKeys.map((key) => (
              <Card key={key} className="rounded-lg">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-base">{AGENT_CONFIG_LABELS[key]}</CardTitle>
                      <CardDescription className="mt-1">支持任意 OpenAI 兼容接口。</CardDescription>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void validateAgent(key)}
                      disabled={isValidating || validatingAgents[key]}
                    >
                      {validatingAgents[key] ? (
                        <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      )}
                      {validatingAgents[key] ? "校验中" : "校验"}
                    </Button>
                  </div>
                  {validation[key].valid && validation[key].message ? (
                    <Badge variant="success">已通过</Badge>
                  ) : null}
                </CardHeader>

                <CardContent className="space-y-3">
                  <label className="block space-y-2">
                    <span className="text-xs font-medium text-slate-600">Base URL</span>
                    <Input
                      value={draft[key].baseUrl}
                      onChange={(event) => updateAgentField(key, "baseUrl", event.target.value)}
                      placeholder="例如 https://api.example.com/v1"
                    />
                  </label>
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
                    {
                      setDraft((current) => ({
                        ...current,
                        openalex_email: event.target.value,
                      }));
                      setValidation((current) => ({
                        ...current,
                        openalex_email: { ...DEFAULT_VALIDATION_MAP.openalex_email },
                      }));
                    }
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
        </div>

        <div className="border-t bg-white px-6 py-4 sm:px-8">
          {error ? (
            <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-3">
              <Button type="button" onClick={validateAll} variant="outline" disabled={isValidating}>
                {isValidating ? (
                  <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="mr-2 h-4 w-4" />
                )}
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
        </div>
      </DialogContent>
    </Dialog>
  );
}
