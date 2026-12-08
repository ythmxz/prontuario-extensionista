"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Plus, FolderOpen, HeartHandshake, ExternalLink } from "lucide-react";
import { API_URL } from "../common";
import { AppShell, PageHeader, StatCard } from "@/components/AppShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Documento = {
  id: number;
  acaoId: number;
  tipo: string;
  titulo: string;
  arquivoUrl: string;
};

type Acao = {
  id: number;
  titulo: string;
  status: string;
};

export default function DocumentosPage() {
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [acoes, setAcoes] = useState<Acao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarDados() {
      try {
        setCarregando(true);
        setErro("");

        const [documentosResponse, acoesResponse] = await Promise.all([
          fetch(`${API_URL}/documentos-acao`),
          fetch(`${API_URL}/acoes-extensionistas`),
        ]);

        if (!documentosResponse.ok || !acoesResponse.ok) {
          throw new Error("Não foi possível carregar os documentos.");
        }

        const [documentosData, acoesData] = await Promise.all([
          documentosResponse.json(),
          acoesResponse.json(),
        ]);

        setDocumentos(documentosData);
        setAcoes(acoesData);
      } catch (error) {
        setErro(
          error instanceof Error
            ? error.message
            : "Erro ao carregar os documentos."
        );
      } finally {
        setCarregando(false);
      }
    }

    carregarDados();
  }, []);

  const acaoPorId = useMemo(
    () => new Map(acoes.map((acao) => [acao.id, acao])),
    [acoes]
  );

  return (
    <AppShell>
      <PageHeader
        title="Documentos"
        description="Documentos associados às ações extensionistas."
        action={
          <Button asChild>
            <Link href="/documentos/novo">
              <Plus className="size-4" />
              Novo documento
            </Link>
          </Button>
        }
      />

      {erro && (
        <Alert variant="destructive">
          <AlertDescription>{erro}</AlertDescription>
        </Alert>
      )}

      {carregando ? (
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Carregando documentos...
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:max-w-xl app-section-gap">
            <StatCard
              title="Documentos"
              value={documentos.length}
              icon={<FolderOpen className="size-5" />}
            />
            <StatCard
              title="Ações extensionistas"
              value={acoes.length}
              icon={<HeartHandshake className="size-5" />}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Documentos cadastrados</CardTitle>
            </CardHeader>
            <CardContent>
              {documentos.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhum documento cadastrado.
                </p>
              ) : (
                <Table className="min-w-[780px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Ação</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Arquivo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documentos.map((documento) => {
                      const acao = acaoPorId.get(documento.acaoId);
                      return (
                        <TableRow key={documento.id}>
                          <TableCell className="font-semibold">
                            {documento.titulo}
                          </TableCell>
                          <TableCell>
                            <Badge variant="default">{documento.tipo}</Badge>
                          </TableCell>
                          <TableCell>
                            {acao?.titulo || `Ação #${documento.acaoId}`}
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {acao?.status || "-"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {documento.arquivoUrl ? (
                              <a
                                href={documento.arquivoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
                              >
                                Abrir arquivo
                                <ExternalLink className="size-3.5" />
                              </a>
                            ) : (
                              "-"
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </AppShell>
  );
}
