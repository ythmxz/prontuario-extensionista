
"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Search, Plus } from "lucide-react";
import Link from "next/link";

import {
  API_URL,
  fetchWithAuth,
  formatarStatus,
  useCurrentUser,
} from "../common";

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

type Paciente = {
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
  const router = useRouter();

  const {
    user,
    loading: loadingUser,
  } = useCurrentUser();

  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");

  useEffect(() => {
    if (loadingUser) return;

    if (!user) {
      setLoading(false);
      router.replace("/login");
      return;
    }

    let active = true;
    const controller = new AbortController();

    async function carregarPacientes() {
      try {
        setLoading(true);
        setErro("");

        const response = await fetchWithAuth(
          `${API_URL}/pacientes`,
          {
            method: "GET",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (response.status === 401) {
          localStorage.removeItem("token");

          window.dispatchEvent(
            new Event("njbv-auth-updated"),
          );

          router.replace("/login");
          return;
        }

        if (!response.ok) {
          let mensagem = `Erro ao carregar pacientes: ${response.status} ${response.statusText}`;

          if (response.status === 403) {
            mensagem = "Você não tem permissão para consultar os pacientes.";
          }

          throw new Error(mensagem);
        }

        const data = await response.json();

        const lista = Array.isArray(data)
          ? data
          : Array.isArray(data?.pacientes)
            ? data.pacientes
            : [];

        if (active) {
          setPacientes(lista);
        }
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        console.error("Erro ao buscar pacientes:", error);

        if (active) {
          setErro(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar os pacientes.",
          );

          setPacientes([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    carregarPacientes();

    return () => {
      active = false;
      controller.abort();
    };
  }, [loadingUser, user, router]);

  const pacientesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    if (!termo) return pacientes;

    return pacientes.filter((paciente) => {
      const nome = paciente.pessoa.nome.toLowerCase();
      const cpf = paciente.pessoa.cpf.toLowerCase();
      const email = paciente.pessoa.email?.toLowerCase() || "";

      return (
        nome.includes(termo) ||
        cpf.includes(termo) ||
        email.includes(termo)
      );
    });
  }, [pacientes, busca]);

  const pacientesAtuais = useMemo(() => {
    return pacientesFiltrados
      .map((paciente) => ({
        ...paciente,
        participacoes: paciente.participacoes.filter(acaoEmAndamento),
      }))
      .filter((paciente) => paciente.participacoes.length > 0);
  }, [pacientesFiltrados]);

  const pacientesSemAcoes = useMemo(() => {
    return pacientesFiltrados.filter(
      (paciente) => paciente.participacoes.length === 0,
    );
  }, [pacientesFiltrados]);

  const pacientesHistoricos = useMemo(() => {
    return pacientesFiltrados
      .map((paciente) => ({
        ...paciente,
        participacoes: paciente.participacoes.filter(acaoAnterior),
      }))
      .filter((paciente) => paciente.participacoes.length > 0);
  }, [pacientesFiltrados]);

  if (loadingUser) {
    return (
      <AppShell>
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Verificando autenticação...
            </p>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <AppShell>
      <PageHeader
        title="Pacientes"
        description="Pacientes das ações extensionistas em andamento e histórico de ações anteriores."
        backHref="/dashboard"
        backLabel="Voltar ao painel"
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
              Carregando pacientes...
            </p>
          </CardContent>
        </Card>
      )}

      {erro && (
        <Alert variant="destructive">
          <AlertTitle>Erro ao carregar pacientes</AlertTitle>
          <AlertDescription>{erro}</AlertDescription>
        </Alert>
      )}

      {!loading && !erro && (
        <div className="app-section-stack">
          <Secao
            titulo="Pacientes em ações em andamento"
            descricao="Pacientes atualmente vinculados a ações em andamento."
            total={pacientesAtuais.length}
            vazio="Nenhum paciente encontrado em ações em andamento."
          >
            {pacientesAtuais.map((paciente) => (
              <CartaoPaciente
                key={paciente.id}
                paciente={paciente}
                badge="Paciente atual"
                tituloLista="Ações em andamento"
                detalhado={false}
              />
            ))}
          </Secao>

          <Secao
            titulo="Pacientes sem ações"
            descricao="Pacientes cadastrados que ainda não participaram de nenhuma ação."
            total={pacientesSemAcoes.length}
            vazio="Nenhum paciente sem ações encontrado."
          >
            {pacientesSemAcoes.map((paciente) => (
              <CartaoPaciente
                key={paciente.id}
                paciente={paciente}
                badge="Sem ações"
                tituloLista=""
                detalhado={false}
              />
            ))}
          </Secao>

          <Secao
            titulo="Pacientes de ações anteriores"
            descricao="Histórico de pacientes de ações já concluídas."
            total={pacientesHistoricos.length}
            vazio="Nenhum paciente encontrado no histórico de ações anteriores."
          >
            {pacientesHistoricos.map((paciente) => (
              <CartaoPaciente
                key={paciente.id}
                paciente={paciente}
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
          {total} {total === 1 ? "paciente" : "pacientes"}
        </Badge>
      </div>

      {total === 0 ? (
        <Card>
          <CardContent>
            <p className="text-center text-sm text-muted-foreground">
              {vazio}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid app-section-gap">{children}</div>
      )}
    </section>
  );
}

function Info({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-xl bg-muted/60 px-3.5 py-2.5">
      <p className="text-xs font-semibold text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 break-words text-sm text-foreground">
        {value}
      </p>
    </div>
  );
}

function CartaoPaciente({
  paciente,
  badge,
  tituloLista,
  detalhado,
}: {
  paciente: Paciente;
  badge: string;
  tituloLista: string;
  detalhado: boolean;
}) {
  const { pessoa } = paciente;
  const atual = paciente.participacoes.length > 0 && !detalhado;
  const semAcoes = paciente.participacoes.length === 0;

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
              <p className="text-xs text-muted-foreground">
                CPF: {pessoa.cpf}
              </p>
            </div>
          </div>

          <Badge
            variant={semAcoes ? "secondary" : atual ? "success" : "default"}
          >
            {badge}
          </Badge>
        </div>

        {!detalhado &&
          (pessoa.email || pessoa.telefone || paciente.escolaridade) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pessoa.email && (
                <Info label="E-mail" value={pessoa.email} />
              )}
              {pessoa.telefone && (
                <Info label="Telefone" value={pessoa.telefone} />
              )}
              {paciente.escolaridade && (
                <Info label="Escolaridade" value={paciente.escolaridade} />
              )}
            </div>
          )}

        {!semAcoes && (
          <div className="flex flex-col gap-3">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {tituloLista}
            </h4>

            <div className="flex flex-col divide-y divide-border">
              {paciente.participacoes.map((participacao) => (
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
                    Frequência:{" "}
                    {formatarFrequencia(participacao.frequencia)}
                  </p>
                  {detalhado && participacao.acao.dataInicio && (
                    <p className="text-xs text-muted-foreground">
                      Início da ação:{" "}
                      {formatarData(participacao.acao.dataInicio)}
                    </p>
                  )}
                  {detalhado && participacao.acao.dataFim && (
                    <p className="text-xs text-muted-foreground">
                      Término da ação:{" "}
                      {formatarData(participacao.acao.dataFim)}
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
