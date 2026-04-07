import * as React from "react";
import { ServiceStatusInline } from "@/components/service-status-inline";

export function AppHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 h-[73px] border-b bg-white/95 backdrop-blur">
      <div className="flex h-full w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="shrink-0 text-xl font-semibold tracking-tight text-slate-900">MathModelSeek</div>
        <ServiceStatusInline />
      </div>
    </header>
  );
}
