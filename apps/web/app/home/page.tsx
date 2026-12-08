import Link from "next/link";

const paginas = [
  { nome: "Agenda", rota: "/agenda" },
  { nome: "Ações", rota: "/acoes" },
  { nome: "Nova Ação", rota: "/acoes/novo" },
  { nome: "Membros", rota: "/membros" },
  { nome: "Novo Membro", rota: "/membros/novo" },
  { nome: "Equipe", rota: "/equipe" },
  { nome: "Participações", rota: "/participacoes" },
  { nome: "Nova Participação", rota: "/participacoes/novo" },
  { nome: "Documentos", rota: "/documentos" },
  { nome: "Novo Documento", rota: "/documentos/novo" },
];

export default function HomeFidelis() {
  return (
    <main className="page-shell-narrow">
      <h1
        style={{
          margin: 0,
        }}
      >
        HomeFidelis
      </h1>

      <p
        style={{
          marginTop: "0.5rem",
          color: "#666",
        }}
      >
        Acesso às páginas do sistema (TODO: tirar essa página quando terminar de arrumar todas)
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(200px, 100%), 1fr))",
          gap: "12px",
          marginTop: "24px",
        }}
      >
        {paginas.map((pagina) => (
          <Link
            key={pagina.rota}
            href={pagina.rota}
            style={{
              color: "#0070f3",
              textDecoration: "none",
              fontSize: "1rem",
              fontWeight: 600,
              padding: "14px 16px",
              borderRadius: "10px",
              border: "1px solid #e2e8f0",
              background: "#f8fafc",
              display: "block",
            }}
          >
            {pagina.nome}
          </Link>
        ))}
      </div>
    </main>
  );
}
