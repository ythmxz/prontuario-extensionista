
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Plus,
  User,
} from "lucide-react";

import {
  API_URL,
  fetchWithAuth,
  useCurrentUser,
} from "../common";

import {
  AppShell,
  PageHeader,
  StatCard,
} from "@/components/AppShell";

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";

import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { cn } from "@/lib/utils";

// ==========================================================
// TIPOS
// ==========================================================

type Atendimento = {
  id: number;
  dataAtendimento: string;
  tipoAtendimento: string;
  motivoConsulta?: string | null;
  prontuario?: {
    paciente?: {
      pessoa?: {
        nome?: string | null;
      } | null;
    } | null;
  } | null;
};

// ==========================================================
// CONSTANTES
// ==========================================================

const TIPOS: Record<string, string> = {
  CONSULTA: "Consulta",
  TRIAGEM: "Triagem",
  ORIENTACAO: "Orientação",
  ACOMPANHAMENTO: "Acompanhamento",
  OUTRO: "Outro",
};

const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const DIAS_SEMANA = [
  "S",
  "T",
  "Q",
  "Q",
  "S",
  "S",
  "D",
];

// ==========================================================
// FUNÇÕES AUXILIARES
// ==========================================================

/**
 * Verifica se duas datas representam o mesmo dia.
 */
function mesmoDia(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Verifica se uma data é válida.
 */
function dataValida(value: string): boolean {
  return !Number.isNaN(new Date(value).getTime());
}

/**
 * Formata o horário de um atendimento.
 */
function formatarHora(data: Date): string {
  if (Number.isNaN(data.getTime())) {
    return "--:--";
  }

  return data.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Extrai os atendimentos da resposta da API.
 */
function extrairAtendimentos(data: unknown): Atendimento[] {
  let registros: unknown[] = [];

  if (Array.isArray(data)) {
    registros = data;
  } else if (
    typeof data === "object" &&
    data !== null &&
    "atendimentos" in data &&
    Array.isArray(data.atendimentos)
  ) {
    registros = data.atendimentos;
  }

  return registros.filter((item): item is Atendimento => {
    if (typeof item !== "object" || item === null) {
      return false;
    }

    const registro = item as Record<string, unknown>;

    return (
      typeof registro.id === "number" &&
      Number.isSafeInteger(registro.id) &&
      typeof registro.dataAtendimento === "string" &&
      dataValida(registro.dataAtendimento) &&
      typeof registro.tipoAtendimento === "string"
    );
  });
}

/**
 * Retorna o nome do paciente quando disponível.
 */
function obterNomePaciente(
  atendimento: Atendimento,
): string {
  return (
    atendimento.prontuario?.paciente?.pessoa?.nome?.trim() ||
    "Paciente não identificado"
  );
}

/**
 * Retorna uma mensagem de erro da API.
 */
async function obterMensagemErro(
  response: Response,
): Promise<string> {
  const contentType = response.headers.get("content-type");

  if (contentType?.includes("application/json")) {
    const data: unknown = await response.json();

    if (
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
    ) {
      return data.message;
    }
  } else {
    const text = await response.text();

    if (text.trim()) {
      return text;
    }
  }

  return `Erro na requisição (${response.status}).`;
}

// ==========================================================
// PÁGINA
// ==========================================================

export default function Agenda() {
  const router = useRouter();

  const {
    user,
    loading: loadingUser,
  } = useCurrentUser();

  const [atendimentos, setAtendimentos] = useState<Atendimento[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [agora, setAgora] = useState(() => new Date());

  // ========================================================
  // AUTENTICAÇÃO
  // ========================================================

  useEffect(() => {
    if (!loadingUser && !user) {
      router.replace("/login");
    }
  }, [loadingUser, user, router]);

  // ========================================================
  // CARREGAMENTO DOS ATENDIMENTOS
  // ========================================================

  useEffect(() => {
    if (loadingUser) {
      return;
    }

    if (!user) {
      setLoading(false);
      return;
    }

    let active = true;

    const controller = new AbortController();

    async function carregarAtendimentos() {
      setLoading(true);
      setErro(null);

      try {
        const response = await fetchWithAuth(
          `${API_URL}/atendimentos`,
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
          throw new Error(
            await obterMensagemErro(response),
          );
        }

        const data: unknown = await response.json();

        if (!active) return;

        setAtendimentos(extrairAtendimentos(data));
        setAgora(new Date());
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        if (active) {
          setErro(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar os atendimentos.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    carregarAtendimentos();

    return () => {
      active = false;
      controller.abort();
    };
  }, [loadingUser, user, router]);

  // ========================================================
  // ATENDIMENTOS DE HOJE
  // ========================================================

  const atendimentosHoje = useMemo(() => {
    return atendimentos
      .filter((atendimento) =>
        mesmoDia(
          new Date(atendimento.dataAtendimento),
          agora,
        ),
      )
      .sort(
        (a, b) =>
          new Date(a.dataAtendimento).getTime() -
          new Date(b.dataAtendimento).getTime(),
      );
  }, [atendimentos, agora]);

  // ========================================================
  // ATENDIMENTOS PENDENTES
  // ========================================================

  const pendentesHoje = useMemo(() => {
    return atendimentosHoje.filter(
      (atendimento) =>
        new Date(atendimento.dataAtendimento) > agora,
    ).length;
  }, [atendimentosHoje, agora]);

  // ========================================================
  // DIAS COM ATENDIMENTOS
  // ========================================================

  const diasComAtendimento = useMemo(() => {
    const dias = new Set<number>();

    atendimentos.forEach((atendimento) => {
      const data = new Date(atendimento.dataAtendimento);

      if (
        data.getFullYear() === agora.getFullYear() &&
        data.getMonth() === agora.getMonth()
      ) {
        dias.add(data.getDate());
      }
    });

    return dias;
  }, [atendimentos, agora]);

  // ========================================================
  // CALENDÁRIO
  // ========================================================

  const diasDoMes = new Date(
    agora.getFullYear(),
    agora.getMonth() + 1,
    0,
  ).getDate();

  const deslocamento =
    (
      new Date(
        agora.getFullYear(),
        agora.getMonth(),
        1,
      ).getDay() + 6
    ) % 7;

  const calendario: (string | number | null)[] = [
    ...DIAS_SEMANA,
    ...Array.from(
      { length: deslocamento },
      () => null,
    ),
    ...Array.from(
      { length: diasDoMes },
      (_, index) => index + 1,
    ),
  ];

  // ========================================================
  // CARREGAMENTO INICIAL
  // ========================================================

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

  // ========================================================
  // RENDERIZAÇÃO
  // ========================================================

  return (
    <AppShell>
      <PageHeader
        title="Agenda"
        description="Organize os atendimentos e horários."
        backHref="/dashboard"
        backLabel="Voltar ao painel"
        action={
          <Button asChild>
            <Link href="/agenda/novo">
              <Plus className="size-4" />
              Novo Atendimento
            </Link>
          </Button>
        }
      />

      {/* INDICADORES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:max-w-xl app-section-gap">
        <StatCard
          title="Atendimentos Hoje"
          value={loading ? "-" : atendimentosHoje.length}
          icon={<CalendarDays className="size-5" />}
        />

        <StatCard
          title="Pendentes"
          value={loading ? "-" : pendentesHoje}
          icon={<Clock3 className="size-5" />}
        />
      </div>

      {/* ERRO */}
      {erro && (
        <Alert variant="destructive">
          <AlertTitle>
            Erro ao carregar atendimentos
          </AlertTitle>

          <AlertDescription>
            {erro}
          </AlertDescription>
        </Alert>
      )}

      {/* CONTEÚDO PRINCIPAL */}
      <div className="grid grid-cols-1 lg:grid-cols-3 app-section-gap">

        {/* ATENDIMENTOS DO DIA */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>
              Atendimentos de Hoje
            </CardTitle>
          </CardHeader>

          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">
                Carregando atendimentos...
              </p>
            ) : erro ? (
              <p className="text-sm text-muted-foreground">
                Não foi possível exibir os atendimentos.
              </p>
            ) : atendimentosHoje.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum atendimento agendado para hoje.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-border">
                {atendimentosHoje.map((atendimento) => {
                  const data = new Date(
                    atendimento.dataAtendimento,
                  );

                  const realizado = data <= agora;

                  return (
                    <div
                      key={atendimento.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        {/* HORÁRIO */}
                        <div className="min-w-18 shrink-0 rounded-xl bg-secondary px-3 py-2 text-center text-sm font-semibold text-primary">
                          {formatarHora(data)}
                        </div>

                        {/* PACIENTE */}
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar
                            fallback={
                              <User className="size-4" />
                            }
                          />

                          <div className="min-w-0">
                            <p className="break-words font-semibold text-foreground">
                              {obterNomePaciente(atendimento)}
                            </p>

                            <p className="text-xs text-muted-foreground">
                              {TIPOS[atendimento.tipoAtendimento] ??
                                atendimento.tipoAtendimento}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* STATUS */}
                      <Badge
                        variant={
                          realizado ? "success" : "warning"
                        }
                      >
                        {realizado && (
                          <CheckCircle2 className="size-3.5" />
                        )}

                        {realizado
                          ? "Realizado"
                          : "Pendente"}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* CALENDÁRIO */}
        <Card>
          <CardHeader>
            <CardTitle>
              {MESES[agora.getMonth()]} {agora.getFullYear()}
            </CardTitle>
          </CardHeader>

          <CardContent>
            <div className="grid grid-cols-7 gap-1 text-center sm:gap-1.5">
              {calendario.map((item, index) => {
                const hoje =
                  typeof item === "number" &&
                  item === agora.getDate();

                const temAtendimento =
                  typeof item === "number" &&
                  diasComAtendimento.has(item);

                const isHeader =
                  typeof item === "string";

                return (
                  <div
                    key={index}
                    className={cn(
                      "relative rounded-xl py-2 text-xs sm:text-sm",
                      isHeader &&
                        "font-semibold text-muted-foreground",
                      typeof item === "number" &&
                        !hoje &&
                        "font-medium text-foreground",
                      hoje &&
                        "bg-primary font-bold text-primary-foreground",
                    )}
                  >
                    {item}

                    {temAtendimento && (
                      <span
                        className={cn(
                          "absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full",
                          hoje
                            ? "bg-white"
                            : "bg-primary",
                        )}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <span className="size-2 rounded-full bg-primary" />
              Dias com atendimento
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
