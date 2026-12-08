"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const empty = { code: "", nip: "", company: "", street: "", postCode: "", city: "", email: "" };

/** Formularz: faktura do opłaconej rezerwacji, gdy klient poprosi o nią później (albo w salonie). */
export function InvoiceForm() {
  const router = useRouter();
  const [f, setF] = useState(empty);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const { code, ...buyer } = f;
    const r = await fetch("/api/admin/invoices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "issue", code, buyer }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: `Wystawiona: ${d.number}. Poszła mailem do klienta.` } : { ok: false, text: d.error ?? "Nie udało się." });
    if (r.ok) {
      setF(empty);
      router.refresh();
    }
  };
  const fields: [keyof typeof empty, string][] = [["code", "Kod rezerwacji"], ["nip", "NIP"], ["company", "Nazwa firmy"], ["street", "Ulica i numer"], ["postCode", "Kod pocztowy"], ["city", "Miasto"], ["email", "E-mail do faktury (puste = mail z rezerwacji)"]];
  return (
    <form onSubmit={submit} className="glass" style={{ padding: 22, display: "grid", gap: 14 }}>
      <div className="form-grid">
        {fields.map(([k, label]) => (
          <div className="field" key={k}>
            <label htmlFor={`fv-${k}`}>{label}</label>
            <input id={`fv-${k}`} className="input" value={f[k]} onChange={(e) => setF({ ...f, [k]: k === "code" ? e.target.value.toUpperCase() : e.target.value })} />
          </div>
        ))}
      </div>
      <div><button className="btn-white" type="submit" disabled={busy || !f.code || !f.nip || !f.company}>{busy ? "Wystawiam…" : "Wystaw i wyślij fakturę"}</button></div>
      {msg && <p className={msg.ok ? "ok" : "err"}>{msg.text}</p>}
    </form>
  );
}

/** Przycisk w tabeli: ponów wystawienie (po błędzie) albo wyślij jeszcze raz. */
export function InvoiceAction({ code, action, label }: { code: string; action: "issue" | "resend" | "fiscal"; label: string }) {
  const router = useRouter();
  const [state, setState] = useState<string | null>(null);
  const run = async () => {
    setState("…");
    const r = await fetch("/api/admin/invoices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, code }) });
    const d = await r.json().catch(() => ({}));
    setState(r.ok ? "Gotowe" : d.error ?? "Błąd");
    router.refresh();
  };
  return (
    <span>
      <button type="button" className="chip" onClick={run} disabled={state === "…"}>{label}</button>
      {state && <span style={{ marginLeft: 8, fontSize: 12, color: "var(--muted)" }}>{state}</span>}
    </span>
  );
}
