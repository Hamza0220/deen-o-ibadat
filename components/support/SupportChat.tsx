"use client";

import { useEffect } from "react";

/**
 * "Help and feedback" live chat by ThriveDesk (a BuildGood perk), answered only by people on our team: NEO, its AI
 * agent, is switched off in the ThriveDesk settings, so no reply here is ever written by AI. Religious questions are
 * pointed to Ask a Teacher by the chat's greeting.
 *
 * Mounted only on grown-up pages (the landing page and the app frame), never in Noor World (children: no chat) or
 * Asaan mode (kept simple). The ThriveDesk domains are allowed in the CSP only outside those sections (next.config.ts).
 * This does the same as ThriveDesk's install snippet, without an inline script.
 */

/** Public widget id from ThriveDesk → Assistant → Installation; not a secret, it is sent to every visitor anyway */
const ASSISTANT_ID = "a36fc7d5-baaa-4da1-b8a7-ed3144a75f16";
const BOOTLOADER = "https://assistant.thrivedesk.com/bootloader.js";
const SCRIPT_ID = "thrivedesk-assistant";

type AssistantQueue = ((method: string, options?: unknown, data?: unknown) => void) & {
  readyQueue: { method: string; options?: unknown; data?: unknown }[];
};

export function SupportChat() {
  useEffect(() => {
    const inject = () => {
      // Load once per visit; moving between grown-up pages keeps the same widget
      if (document.getElementById(SCRIPT_ID)) return;
      const w = window as unknown as { Assistant?: AssistantQueue };
      if (!w.Assistant) {
        // Calls made before the bootloader arrives wait in readyQueue, as in ThriveDesk's own snippet
        const readyQueue: AssistantQueue["readyQueue"] = [];
        const queue = (method: string, options?: unknown, data?: unknown) => {
          readyQueue.push({ method, options, data });
        };
        w.Assistant = Object.assign(queue, { readyQueue });
      }
      w.Assistant("init", ASSISTANT_ID);
      const script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.async = true;
      script.src = BOOTLOADER;
      document.body.appendChild(script);
    };

    if (navigator.onLine) {
      inject();
      return;
    }
    window.addEventListener("online", inject, { once: true });
    return () => window.removeEventListener("online", inject);
  }, []);

  return null;
}
