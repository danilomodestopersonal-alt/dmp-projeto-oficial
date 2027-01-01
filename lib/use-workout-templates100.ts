import { useEffect, useRef, useState } from "react";

const url = "/api/workout-templates";
type Library<T> = { items: T[]; version: string | null };
const version = (value: unknown): value is string =>
  typeof value === "string" && Number.isFinite(Date.parse(value));

// Keep the version beside the exact list it describes. A read never triggers a write.
export function useWorkoutTemplates100<T>(editing: boolean) {
  const [library, setLibrary] = useState<Library<T> | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const writing = useRef(false);

  useEffect(() => {
    if (!editing || library || error) return;
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const response = await fetch(url, { cache: "no-store", signal });
        const body = await response.json();
        if (!response.ok || body?.ok !== true || !Array.isArray(body.data) ||
            !(body.updatedAt === null && !body.data.length || version(body.updatedAt))) throw Error();
        if (!signal.aborted) setLibrary({ items: body.data, version: body.updatedAt });
      } catch {
        if (!signal.aborted) setError("Não foi possível carregar seus modelos.");
      }
    }
    void load();
    return () => controller.abort();
  }, [editing, library, error]);

  async function save(items: T[]) {
    if (!editing || !library || error || writing.current || items === library.items) return false;
    writing.current = true;
    setSaving(true);
    try {
      const headers: Record<string,string> = { "Content-Type": "application/json" };
      if (library.version) headers["X-DMP-Expected-Updated-At"] = library.version;
      const response = await fetch(url, { method: "PUT", headers, body: JSON.stringify(items) });
      if (response.status === 409) {
        setError("Outro aparelho ou aba alterou a biblioteca. A gravação foi bloqueada. Recarregue os modelos e confira a lista.");
        return false;
      }
      const body = await response.json();
      if (!response.ok || body?.ok !== true || !version(body.updatedAt)) throw Error();
      setLibrary({ items, version: body.updatedAt });
      return true;
    } catch {
      // A lost response can mean the write committed. Re-read before another edit.
      setError("O DMP não confirmou a gravação. Recarregue os modelos e confira a lista.");
      return false;
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  return {
    items: library?.items,
    ready: !!library && !saving && !error,
    saving, error, save,
    retry() { setLibrary(null); setError(""); }
  };
}
