"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Search, Plus } from "lucide-react";
import Link from "next/link";
import { API_URL } from "../common";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Participacao = {
  id: number;
  dataParticipacao: string;
  frequencia: string;
  observacoes?: string | null;
  acao: {
    id: number;
    titulo: string;
    status: string;
    dataInicio: string;
    dataFim?: string | null;
  };
};

type Participante = {
  id: number;
  pessoaId: number;
  escolaridade?: string | null;
  nomeResponsavel?: string | null;
  telResponsavel?: string | null;
  observacoes?: string | null;
  pessoa: {
    id: number;
    nome: string;
    cpf: string;
    dataNascimento?: string | null;
    sexo?: string | null;
    telefone?: string | null;
    email?: string | null;
    endereco?: string | null;
    municipio?: string | null;
    uf?: string | null;
  };
  participacoes: Participacao[];
};

function formatarData(data?: string | null) {
  if (!data) return "Não informada";
  const valor = new Date(data);
  if (Number.isNaN(valor.getTime())) return data;
  return valor.toLocaleDateString("pt-BR");
}

function formatarStatus(status: string) {
  switch (status) {
    case "EM_ANDAMENTO":
      return "Em andamento";
    case "CONCLUIDA":
      return "Concluída";
    case "PLANEJADA":
      return "Planejada";
    case "CANCELADA":
      return "Cancelada";
    default:
      return status;
  }
}

function formatarFrequencia(frequencia: string) {
  switch (frequencia) {
    case "PRESENTE":
      return "Presente";
    case "AUSENTE":
      return "Ausente";
    case "JUSTIFICADO":
      return "Justificado";
    default:
      return frequencia;
  }
}

function acaoEmAndamento(participacao: Participacao) {
  return participacao.acao.status === "EM_ANDAMENTO";
}

function acaoAnterior(participacao: Participacao) {
  return participacao.acao.status === "CONCLUIDA";
}

export default function Pacientes() {
  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");

  useEffect(() => {
    async function carregarParticipantes() {
      try {
        setLoading(true);
        setErro("");

        const response = await fetch(`${API_URL}/participantes`, {
          method: "GET",
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error(
            `Erro ao carregar participantes: ${response.status} ${response.statusText}`
          );
        }

        const data = await response.json();
        setParticipantes(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Erro ao buscar participantes:", error);
        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os participantes."
        );
        setParticipantes([]);
      } finally {
        setLoading(false);
      }
    }

    carregarParticipantes();
  }, []);

  const participantesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return participantes;

    return participantes.filter((participante) => {
      const nome = participante.pessoa.nome.toLowerCase();
      const cpf = participante.pessoa.cpf.toLowerCase();
      const email = participante.pessoa.email?.toLowerCase() || "";

      return (
        nome.includes(termo) ||
        cpf.includes(termo) ||
        email.includes(termo)
      );
    });
  }, [participantes, busca]);

  const participantesAtuais = useMemo(() => {
    return participantesFiltrados
      .map((participante) => ({
        ...participante,
        participacoes: participante.participacoes.filter(acaoEmAndamento),
      }))
      .filter((participante) => participante.participacoes.length > 0);
  }, [participantesFiltrados]);

  const participantesSemAcoes = useMemo(() => {
    return participantesFiltrados.filter(
      (participante) => participante.participacoes.length === 0
    );
  }, [participantesFiltrados]);

  const participantesHistoricos = useMemo(() => {
    return participantesFiltrados
      .map((participante) => ({
        ...participante,
        participacoes: participante.participacoes.filter(acaoAnterior),
      }))
      .filter((participante) => participante.participacoes.length > 0);
  }, [participantesFiltrados]);

  return (
    <AppShell>
      <PageHeader
        title="Pacientes"
        description="Participantes das ações extensionistas em andamento e histórico de ações anteriores."
        action={
          <Button asChild>
            <Link href="/pacientes/novo">
              <Plus className="size-4" />
              Novo Paciente
            </Link>
          </Button>
        }
      />

      {/* BARRA DE BUSCA */}
      <div className="relative w-full sm:max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
          placeholder="Nome, CPF ou e-mail"
          aria-label="Buscar paciente"
          className="bg-card pl-10"
        />
      </div>

      {loading && (
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Carregando participantes...
            </p>
          </CardContent>
        </Card>
      )}

      {erro && (
        <Alert variant="destructive">
          <AlertTitle>Erro ao carregar participantes</AlertTitle>
          <AlertDescription>{erro}</AlertDescription>
        </Alert>
      )}

      {!loading && (
        <div className="app-section-stack">
          <Secao
            titulo="Participantes em ações em andamento"
            descricao="Participantes atualmente vinculados a ações em andamento."
            total={participantesAtuais.length}
            vazio="Nenhum participante encontrado em ações em andamento."
          >
            {participantesAtuais.map((participante) => (
              <CartaoParticipante
                key={participante.id}
                participante={participante}
                badge="Participante atual"
                tituloLista="Ações em andamento"
                detalhado={false}
              />
            ))}
          </Secao>

          <Secao
            titulo="Pacientes sem ações"
            descricao="Pacientes cadastrados que ainda não participaram de nenhuma ação."
            total={participantesSemAcoes.length}
            vazio="Nenhum paciente sem ações encontrado."
          >
            {participantesSemAcoes.map((participante) => (
              <CartaoParticipante
                key={participante.id}
                participante={participante}
                badge="Sem ações"
                tituloLista=""
                detalhado={false}
              />
            ))}
          </Secao>

          <Secao
            titulo="Participantes de ações anteriores"
            descricao="Histórico de participantes de ações já concluídas."
            total={participantesHistoricos.length}
            vazio="Nenhum participante encontrado no histórico de ações anteriores."
          >
            {participantesHistoricos.map((participante) => (
              <CartaoParticipante
                key={participante.id}
                participante={participante}
                badge="Histórico"
                tituloLista="Histórico de ações"
                detalhado
              />
            ))}
          </Secao>
        </div>
      )}
    </AppShell>
  );
}

function Secao({
  titulo,
  descricao,
  total,
  vazio,
  children,
}: {
  titulo: string;
  descricao: string;
  total: number;
  vazio: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground sm:text-xl">
            {titulo}
          </h2>
          <p className="text-sm text-muted-foreground">{descricao}</p>
        </div>

        <Badge variant="default">
          {total} {total === 1 ? "participante" : "participantes"}
        </Badge>
      </div>

      {total === 0 ? (
        <Card>
          <CardContent>
            <p className="text-center text-sm text-muted-foreground">{vazio}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid app-section-gap">{children}</div>
      )}
    </section>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-muted/60 px-3.5 py-2.5">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="mt-0.5 break-words text-sm text-foreground">{value}</p>
    </div>
  );
}

function CartaoParticipante({
  participante,
  badge,
  tituloLista,
  detalhado,
}: {
  participante: Participante;
  badge: string;
  tituloLista: string;
  detalhado: boolean;
}) {
  const { pessoa } = participante;
  const atual = participante.participacoes.length > 0 && !detalhado;
  const semAcoes = participante.participacoes.length === 0;

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar fallback={pessoa.nome.charAt(0).toUpperCase()} />
            <div className="min-w-0">
              <p className="break-words font-semibold text-foreground">
                {pessoa.nome}
              </p>
              <p className="text-xs text-muted-foreground">CPF: {pessoa.cpf}</p>
            </div>
          </div>

          <Badge
            variant={semAcoes ? "secondary" : atual ? "success" : "default"}
          >
            {badge}
          </Badge>
        </div>

        {!detalhado &&
          (pessoa.email || pessoa.telefone || participante.escolaridade) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pessoa.email && <Info label="E-mail" value={pessoa.email} />}
              {pessoa.telefone && (
                <Info label="Telefone" value={pessoa.telefone} />
              )}
              {participante.escolaridade && (
                <Info label="Escolaridade" value={participante.escolaridade} />
              )}
            </div>
          )}

        {!semAcoes && (
          <div className="flex flex-col gap-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {tituloLista}
            </h4>

            <div className="flex flex-col divide-y divide-border">
              {participante.participacoes.map((participacao) => (
                <div
                  key={participacao.id}
                  className="py-3 first:pt-0 last:pb-0 text-sm leading-relaxed"
                >
                  <p className="font-semibold text-foreground">
                    {participacao.acao.titulo}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Status: {formatarStatus(participacao.acao.status)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Data da participação:{" "}
                    {formatarData(participacao.dataParticipacao)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Frequência: {formatarFrequencia(participacao.frequencia)}
                  </p>
                  {detalhado && participacao.acao.dataInicio && (
                    <p className="text-xs text-muted-foreground">
                      Início da ação:{" "}
                      {formatarData(participacao.acao.dataInicio)}
                    </p>
                  )}
                  {detalhado && participacao.acao.dataFim && (
                    <p className="text-xs text-muted-foreground">
                      Término da ação: {formatarData(participacao.acao.dataFim)}
                    </p>
                  )}
                  {participacao.observacoes && (
                    <p className="text-xs text-muted-foreground">
                      Observações: {participacao.observacoes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
