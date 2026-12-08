"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Plus, ClipboardCheck, Users, HeartHandshake } from "lucide-react";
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

type Participacao = {
  id: number;
  participanteId: number;
  acaoId: number;
  dataParticipacao: string;
  frequencia: string;
  observacoes?: string | null;
};

type Participante = {
  id: number;
  pessoaId: number;
  pessoa?: {
    id: number;
    nome: string;
  };
};

type Acao = {
  id: number;
  titulo: string;
  status: string;
};

export default function ParticipacoesPage() {
  const [participacoes, setParticipacoes] = useState<Participacao[]>([]);
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [acoes, setAcoes] = useState<Acao[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarDados() {
      try {
        setCarregando(true);
        setErro("");

        const [
          participacoesResponse,
          participantesResponse,
          acoesResponse,
        ] = await Promise.all([
          fetch(`${API_URL}/participacoes-acao`),
          fetch(`${API_URL}/participantes`),
          fetch(`${API_URL}/acoes-extensionistas`),
        ]);

        if (
          !participacoesResponse.ok ||
          !participantesResponse.ok ||
          !acoesResponse.ok
        ) {
          throw new Error("Não foi possível carregar as participações.");
        }

        const [participacoesData, participantesData, acoesData] =
          await Promise.all([
            participacoesResponse.json(),
            participantesResponse.json(),
            acoesResponse.json(),
          ]);

        setParticipacoes(participacoesData);
        setParticipantes(participantesData);
        setAcoes(acoesData);
      } catch (error) {
        setErro(
          error instanceof Error
            ? error.message
            : "Erro ao carregar as participações."
        );
      } finally {
        setCarregando(false);
      }
    }

    carregarDados();
  }, []);

  const participantePorId = useMemo(
    () =>
      new Map(
        participantes.map((participante) => [participante.id, participante])
      ),
    [participantes]
  );

  const acaoPorId = useMemo(
    () => new Map(acoes.map((acao) => [acao.id, acao])),
    [acoes]
  );

  function obterNomeParticipante(participanteId: number) {
    const participante = participantePorId.get(participanteId);
    return participante?.pessoa?.nome || `Participante #${participanteId}`;
  }

  function formatarData(data: string) {
    const somenteData = data.includes("T") ? data.split("T")[0] : data;
    const partes = somenteData.split("-");
    if (partes.length !== 3) return data;
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }

  return (
    <AppShell>
      <PageHeader
        title="Participações"
        description="Registros de participação dos participantes nas ações extensionistas."
        action={
          <Button asChild>
            <Link href="/participacoes/novo">
              <Plus className="size-4" />
              Nova participação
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
              Carregando participações...
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 app-section-gap">
            <StatCard
              title="Registros"
              value={participacoes.length}
              icon={<ClipboardCheck className="size-5" />}
            />
            <StatCard
              title="Participantes"
              value={participantes.length}
              icon={<Users className="size-5" />}
            />
            <StatCard
              title="Ações"
              value={acoes.length}
              icon={<HeartHandshake className="size-5" />}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Registros de participação</CardTitle>
            </CardHeader>
            <CardContent>
              {participacoes.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nenhuma participação cadastrada.
                </p>
              ) : (
                <Table className="min-w-[780px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Participante</TableHead>
                      <TableHead>Ação</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Frequência</TableHead>
                      <TableHead>Status da ação</TableHead>
                      <TableHead>Observações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {participacoes.map((participacao) => {
                      const acao = acaoPorId.get(participacao.acaoId);
                      return (
                        <TableRow key={participacao.id}>
                          <TableCell className="font-medium">
                            {obterNomeParticipante(participacao.participanteId)}
                          </TableCell>
                          <TableCell>
                            {acao?.titulo || `Ação #${participacao.acaoId}`}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            {formatarData(participacao.dataParticipacao)}
                          </TableCell>
                          <TableCell>
                            <Badge variant="default">
                              {participacao.frequencia}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              {acao?.status || "-"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {participacao.observacoes || "-"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <div>
            <Button asChild variant="link" className="px-0">
              <Link href="/pacientes">← Ver participantes</Link>
            </Button>
          </div>
        </>
      )}
    </AppShell>
  );
}
