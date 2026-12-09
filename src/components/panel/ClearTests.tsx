"use client";
import { useState } from "react";

/** Przycisk do jednorazowego wyczyszczenia testowych rezerwacji przed otwarciem (bez zwrotów, bez maili). */
export default function ClearTests({ count }: { count: number }) {
  const [step, setStep] = useState<"idle" | "confirm" | "busy" | "done">("idle");
  const [msg, setMsg] = useState("");
  async function run() {
    setStep("busy");
    const r = await fetch("/api/admin/bookings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "clear-tests" }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) {
      setStep("done");
      setMsg(`Odwołano ${j.count} rezerwacji. Kalendarz jest pusty.`);
      setTimeout(() => location.reload(), 1200);
    } else {
      setStep("idle");
      setMsg(j.error === "forbidden" ? "Tylko właściciel może to zrobić." : "Nie udało się. Spróbuj ponownie.");
    }
  }
  if (!count && step !== "done") return null;
  return (
    <div className="glass" style={{ padding: "16px 18px", marginBottom: 22, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", justifyContent: "space-between" }}>
      <span style={{ fontSize: 14 }}>
        Przed otwarciem: w systemie jest <b>{count}</b> testowych rezerwacji (wszystkie dni). Odwołanie nie zwraca pieniędzy i nie wysyła maili.
      </span>
      {step === "idle" && <button className="btn-ghost" type="button" onClick={() => setStep("confirm")}>Wyczyść testowe rezerwacje</button>}
      {step === "confirm" && (
        <span style={{ display: "flex", gap: 8 }}>
          <button className="btn-ghost" type="button" style={{ borderColor: "#e5322d", color: "#e5322d" }} onClick={run}>Tak, odwołaj wszystkie {count}</button>
          <button className="btn-ghost" type="button" onClick={() => setStep("idle")}>Anuluj</button>
        </span>
      )}
      {step === "busy" && <span>Odwołuję…</span>}
      {msg && <span style={{ width: "100%", fontSize: 14 }}>{msg}</span>}
    </div>
  );
}
