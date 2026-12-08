"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Card, CardContent } from "@/components/ui/card";

const paginas = [
  { nome: "Dashboard", rota: "/dashboard" },
  { nome: "Pacientes", rota: "/pacientes" },
  { nome: "Prontuários", rota: "/prontuarios" },
  { nome: "Agenda", rota: "/agenda" },
  { nome: "Relatórios", rota: "/relatorios" },
  { nome: "Configurações", rota: "/configuracoes" },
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
    <AppShell protectedRoute={false}>
      <PageHeader
        title="Mapa de Páginas"
        description="Acesso rápido às páginas do sistema"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {paginas.map((pagina) => (
          <Link key={pagina.rota} href={pagina.rota} className="group block">
            <Card className="transition-colors group-hover:border-primary/50 group-hover:bg-accent/40">
              <CardContent className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground group-hover:text-primary">
                  {pagina.nome}
                </span>
                <ArrowUpRight className="size-4 text-muted-foreground group-hover:text-primary" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
