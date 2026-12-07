"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SettleButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const run = async () => {
    if (!window.confirm("Zamknąć rozliczenie od ostatniego rozliczenia do teraz?")) return;
    setBusy(true);
    setErr(null);
    const r = await fetch("/api/admin/settlements", { method: "POST" });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) router.push(`/panel/rozliczenia/${d.id}`);
    else setErr(d.error ?? "Nie udało się.");
  };
  return (
    <span>
      <button type="button" className="btn-white" style={{ height: 46 }} onClick={run} disabled={busy}>{busy ? "Rozliczam…" : "Rozlicz do teraz"}</button>
      {err && <span className="err" style={{ marginLeft: 10 }}>{err}</span>}
    </span>
  );
}
