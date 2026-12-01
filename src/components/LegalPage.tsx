export default function LegalPage({ title, updated, html, pdf, children }: { title: string; updated: string; html?: string; pdf?: string; children?: React.ReactNode }) {
  return (
    <div className="wrap page-hero">
      <h1 style={{ fontSize: "clamp(44px, 6vw, 96px)" }}>{title}</h1>
      <p style={{ fontSize: 14 }}>
        Obowiązuje od {updated}
        {pdf ? (
          <>
            {" · "}
            <a href={pdf} download style={{ textDecoration: "underline" }}>Pobierz PDF</a>
          </>
        ) : null}
      </p>
      {html ? <div className="prose legal" style={{ marginTop: 30 }} dangerouslySetInnerHTML={{ __html: html }} /> : <div className="prose" style={{ marginTop: 30 }}>{children}</div>}
    </div>
  );
}
