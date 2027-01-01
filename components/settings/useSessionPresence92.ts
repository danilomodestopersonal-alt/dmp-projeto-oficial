"use client";

import { useEffect } from "react";

// An open, visible DMP tab is a check-in, not proof of user interaction.
// No cookie refresh. The normal DMP handler takes care of an expired session.
export function useSessionPresence92() {
  useEffect(() => {
    const period = 5 * 60 * 1000;
    let last = 0;
    let inFlight: AbortController | null = null;
    async function check() {
      if (document.visibilityState !== "visible" || inFlight || Date.now() - last < 60000) return;
      last = Date.now();
      inFlight = new AbortController();
      const timer = window.setTimeout(() => inFlight?.abort(), 12000);
      try {
        await window.fetch("/api/settings/sessions/seen", {
          method: "POST", cache: "no-store", credentials: "same-origin",
          headers: { "Content-Type": "application/json", "X-DMP-Session": "present" },
          body: "{}", signal: inFlight.signal
        });
      } catch {
        // An offline device or a failed check-in must not sign the owner out.
      } finally {
        window.clearTimeout(timer);
        inFlight = null;
      }
    }
    void check();
    const interval = window.setInterval(check, period);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
      inFlight?.abort();
    };
  }, []);
}
