"use client";

import { useState } from "react";
import { Compass, MessageSquare } from "lucide-react";
import { ChatPanel } from "./chat-panel";
import { ProjectAdvisorPanel } from "./project-advisor-panel";

export function AiChatWorkspace() {
  const [tab, setTab] = useState<"chat" | "advisor">("chat");

  return (
    <section className="card mt-8 overflow-hidden shadow-xl shadow-black/5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-gradient-to-r from-accent to-accent-hover px-5 py-3.5 text-accent-foreground">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
            ✨
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-accent bg-success" />
          </span>
          <div>
            <p className="text-sm font-semibold leading-tight">DevDict AI</p>
            <p className="text-[11px] leading-tight text-accent-foreground/80">
              Developer Dictionary &amp; Project Advisor · Online
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-lg bg-black/20 p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab("chat")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-colors ${
              tab === "chat"
                ? "bg-background text-foreground shadow-sm"
                : "text-accent-foreground/85 hover:text-white"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Tanya Tools &amp; Kamus
          </button>
          <button
            type="button"
            onClick={() => setTab("advisor")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition-colors ${
              tab === "advisor"
                ? "bg-background text-foreground shadow-sm"
                : "text-accent-foreground/85 hover:text-white"
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Rancang Proyek
          </button>
        </div>
      </div>

      <div className="h-[68vh] min-h-[480px]">
        {tab === "chat" ? <ChatPanel variant="page" /> : <ProjectAdvisorPanel />}
      </div>
    </section>
  );
}
