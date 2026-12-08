"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { API_URL } from "../common";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type Acao = {
  id: number;
  titulo: string;
  descricao: string;
  modalidade: string;
  status: string;
  cargaHoraria: number;
};

export default function AcoesPage() {
  const [acoes, setAcoes] = useState<Acao[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/acoes-extensionistas`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Erro na API: ${res.status} ${res.statusText}`);
        }
        return res.json();
      })
      .then((data) => {
        setAcoes(Array.isArray(data) ? data : data.acoes || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Erro ao buscar ações:", err);
        setErro(err.message);
        setLoading(false);
      });
  }, []);

  return (
    <AppShell>
      <PageHeader
        title="Ações Extensionistas"
        description="Gerenciamento das ações extensionistas cadastradas no sistema."
        action={
          <Button asChild>
            <Link href="/acoes/novo">
              <Plus className="size-4" />
              Nova Ação
            </Link>
          </Button>
        }
      />

      {loading && (
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Carregando ações...
            </p>
          </CardContent>
        </Card>
      )}

      {erro && (
        <Alert variant="destructive">
          <AlertDescription>Falha ao carregar: {erro}</AlertDescription>
        </Alert>
      )}

      {!loading && !erro && acoes.length === 0 && (
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Nenhuma ação cadastrada no banco de dados.
            </p>
          </CardContent>
        </Card>
      )}

      {!loading && acoes.length > 0 && (
        <div className="grid app-section-gap">
          {acoes.map((acao) => (
            <Card key={acao.id}>
              <CardContent className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-lg font-semibold text-primary">
                    {acao.titulo}
                  </h3>
                  <Badge variant="default">{acao.status}</Badge>
                </div>

                <p className="text-sm leading-relaxed text-foreground">
                  {acao.descricao}
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Badge variant="secondary">
                    Modalidade: {acao.modalidade}
                  </Badge>
                  <Badge variant="secondary">
                    Carga Horária: {acao.cargaHoraria}h
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
