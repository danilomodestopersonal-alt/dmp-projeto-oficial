"use client";

import {useEffect, useRef, useState} from "react";
import {initials} from "./directory74";

// Only pending jobs are shared. Never cache a student's photo in the roster,
// browser storage or module scope. Reopening the directory reads fresh data.
const waiting = new Set<() => Promise<void>>();
let running = 0;
function drain() {
  for (const run of waiting) {
    if (running >= 3) break;
    waiting.delete(run);
    running++;
    void run().finally(() => { running--; drain(); });
  }
}

function requestPortrait(studentId: string, display: (photo: string | null) => void) {
  const controller = new AbortController();
  const {signal} = controller;
  const run = async () => {
    const timer = window.setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch("/api/students/photo?studentId=" + encodeURIComponent(studentId),
        {signal, cache:"no-store", mode:"same-origin"});
      const row = response.ok ? await response.json() : null;
      const valid = row?.ok === true && row.studentId === studentId &&
        typeof row.photo === "string" && row.photo.startsWith("data:image/jpeg;base64,");
      if (!signal.aborted) display(valid ? row.photo : null);
    } catch {
      if (!signal.aborted) display(null);
    } finally {
      window.clearTimeout(timer);
    }
  };
  waiting.add(run);
  drain();
  return () => { waiting.delete(run); controller.abort(); };
}

// The enclosing row is keyed by student ID, even when filtering or reordering.
export default function DirectoryPhoto83({studentId, name}: {studentId: string; name: string}) {
  const target = useRef<HTMLSpanElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  useEffect(() => {
    let nearby = false, loaded = false, disposed = false;
    let cancel: (() => void) | undefined;
    function update() {
      if (disposed || !nearby || document.hidden) {
        cancel?.();
        cancel = undefined;
      } else if (!loaded && !cancel) {
        cancel = requestPortrait(studentId, value => {
          loaded = true;
          setPhoto(value);
        });
      }
    }
    function refresh() {
      loaded = false;
      cancel?.();
      cancel = undefined;
      setPhoto(null);
      update();
    }
    const observer = typeof IntersectionObserver === "undefined" ? null :
      new IntersectionObserver(entries => {
        nearby = entries[entries.length - 1].isIntersecting;
        update();
      }, {rootMargin:"160px 0px"});
    if (observer) observer.observe(target.current!);
    else { nearby = true; update(); }
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      disposed = true;
      observer?.disconnect();
      cancel?.();
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [studentId]);

  return <span ref={target} className="student-avatar" data-directory-photo="" aria-hidden="true">
    {photo ? <img alt="" src={photo} draggable={false} onError={() => setPhoto(null)}/> : initials(name)}
  </span>;
}
