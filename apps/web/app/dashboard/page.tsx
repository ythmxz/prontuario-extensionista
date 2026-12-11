"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  ClipboardList,
  HeartHandshake,
  FileText,
  UserPlus,
  FileCheck2,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

import {
  API_URL,
  getWithAuth,
  hasMinRole,
  useCurrentUser,
} from "../common";

import { AppShell, PageHeader, StatCard } from "@/components/AppShell";
import { useAppearance } from "@/components/AppearanceProvider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type Paciente = {
  id: number;
};

type Atendimento = {
  id: number;
  dataAtendimento: string;
  tipoAtendimento?: string | null;
};

type Acao = {
  id: number;
};

type Prontuario = {
  id: number;
  dataAbertura: string;
};

type DadosDashboard = {
  pacientes: Paciente[];
  atendimentos: Atendimento[];
  acoes: Acao[];
  prontuarios: Prontuario[];
};

type GraficoAtendimento = {
  name: string;
  value: number;
};

function extrairLista<T>(dados: unknown): T[] {
  if (Array.isArray(dados)) {
    return dados as T[];
  }

  return [];
}

function obterChaveData(data: Date): string {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function formatarData(data?: string | null): string {
  if (!data) return "Data não informada";

  const dataFormatada = new Date(data);

  if (Number.isNaN(dataFormatada.getTime())) {
    return "Data não informada";
  }

  return dataFormatada.toLocaleDateString("pt-BR");
}

function formatarTipoAtendimento(tipo?: string | null): string {
  if (!tipo) return "Novo atendimento cadastrado";

  const tipos: Record<string, string> = {
    CONSULTA: "Consulta",
    TRIAGEM: "Triagem",
    ORIENTACAO: "Orientação",
    ACOMPANHAMENTO: "Acompanhamento",
    OUTRO: "Outro",
  };

  return tipos[tipo] ?? tipo.replaceAll("_", " ");
}

async function obterMensagemErro(
  response: Response,
  fallback: string,
): Promise<string> {
  try {
    const dados: unknown = await response.json();

    if (
      typeof dados === "object" &&
      dados !== null &&
      "message" in dados &&
      typeof dados.message === "string"
    ) {
      return dados.message;
    }
  } catch {
    // Mantém a mensagem padrão.
  }

  return fallback;
}

function gerarDadosGrafico(
  atendimentos: Atendimento[],
): GraficoAtendimento[] {
  const hoje = new Date();
  const quantidadePorDia = new Map<string, number>();

  for (let i = 6; i >= 0; i--) {
    const data = new Date(hoje);
    data.setDate(hoje.getDate() - i);

    quantidadePorDia.set(obterChaveData(data), 0);
  }

  atendimentos.forEach((atendimento) => {
    if (!atendimento.dataAtendimento) return;

    const data = new Date(atendimento.dataAtendimento);

    if (Number.isNaN(data.getTime())) return;

    const chave = obterChaveData(data);

    if (quantidadePorDia.has(chave)) {
      quantidadePorDia.set(
        chave,
        (quantidadePorDia.get(chave) ?? 0) + 1,
      );
    }
  });

  return Array.from(quantidadePorDia.entries()).map(
    ([chave, value]) => {
      const [ano, mes, dia] = chave.split("-").map(Number);
      const data = new Date(ano, mes - 1, dia);

      const nomeDia = data
        .toLocaleDateString("pt-BR", { weekday: "short" })
        .replace(".", "");

      return {
        name: nomeDia.charAt(0).toUpperCase() + nomeDia.slice(1),
        value,
      };
    },
  );
}

export default function Dashboard() {
  const router = useRouter();

  const {
    user,
    role,
    loading: loadingUser,
  } = useCurrentUser();

  const { settings } = useAppearance();
  const isDark = settings.darkMode;

  const podeVerDadosClinicos = hasMinRole(role, "PROFESSOR");

  const [dados, setDados] = useState<DadosDashboard>({
    pacientes: [],
    atendimentos: [],
    acoes: [],
    prontuarios: [],
  });

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (loadingUser) return;

    if (!user) {
      setCarregando(false);
      router.replace("/login");
      return;
    }

    let ativo = true;
    const controller = new AbortController();

    async function carregarMetricas() {
      try {
        setCarregando(true);
        setErro("");

        const [acoesResponse, atendimentosResponse] =
          await Promise.all([
            getWithAuth(`${API_URL}/acoes-extensionistas`, {
              cache: "no-store",
              signal: controller.signal,
            }),
            getWithAuth(`${API_URL}/atendimentos`, {
              cache: "no-store",
              signal: controller.signal,
            }),
          ]);

        const respostas: Response[] = [
          acoesResponse,
          atendimentosResponse,
        ];

        if (podeVerDadosClinicos) {
          const [pacientesResponse, prontuariosResponse] =
            await Promise.all([
              getWithAuth(`${API_URL}/pacientes`, {
                cache: "no-store",
                signal: controller.signal,
              }),
              getWithAuth(`${API_URL}/prontuarios`, {
                cache: "no-store",
                signal: controller.signal,
              }),
            ]);

          respostas.push(pacientesResponse, prontuariosResponse);
        }

        if (respostas.some((response) => response.status === 401)) {
          localStorage.removeItem("token");
          window.dispatchEvent(new Event("njbv-auth-updated"));
          router.replace("/login");
          return;
        }

        if (respostas.some((response) => response.status === 403)) {
          throw new Error(
            "Seu perfil não tem permissão para consultar algumas métricas.",
          );
        }

        const respostaComErro = respostas.find(
          (response) => !response.ok,
        );

        if (respostaComErro) {
          throw new Error(
            await obterMensagemErro(
              respostaComErro,
              "Não foi possível carregar as métricas do painel.",
            ),
          );
        }

        const [acoesData, atendimentosData] = await Promise.all([
          acoesResponse.json(),
          atendimentosResponse.json(),
        ]);

        let pacientesData: unknown = [];
        let prontuariosData: unknown = [];

        if (podeVerDadosClinicos) {
          const [pacientesResponse, prontuariosResponse] =
            respostas.slice(2);

          [pacientesData, prontuariosData] = await Promise.all([
            pacientesResponse.json(),
            prontuariosResponse.json(),
          ]);
        }

        if (!ativo) return;

        setDados({
          acoes: extrairLista<Acao>(acoesData),
          atendimentos: extrairLista<Atendimento>(atendimentosData),
          pacientes: extrairLista<Paciente>(pacientesData),
          prontuarios: extrairLista<Prontuario>(prontuariosData),
        });
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        if (ativo) {
          setErro(
            error instanceof Error
              ? error.message
              : "Erro ao carregar os dados do painel.",
          );
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    carregarMetricas();

    return () => {
      ativo = false;
      controller.abort();
    };
  }, [loadingUser, user, podeVerDadosClinicos, router]);

  const dadosGrafico = useMemo(
    () => gerarDadosGrafico(dados.atendimentos),
    [dados.atendimentos],
  );

  const atendimentosHoje = useMemo(() => {
    const hoje = obterChaveData(new Date());

    return dados.atendimentos.filter((atendimento) => {
      if (!atendimento.dataAtendimento) return false;

      const data = new Date(atendimento.dataAtendimento);

      return (
        !Number.isNaN(data.getTime()) &&
        obterChaveData(data) === hoje
      );
    }).length;
  }, [dados.atendimentos]);

  const atendimentoRecente = useMemo(
    () =>
      [...dados.atendimentos]
        .filter((item) => item.dataAtendimento)
        .sort(
          (a, b) =>
            new Date(b.dataAtendimento).getTime() -
            new Date(a.dataAtendimento).getTime(),
        )[0],
    [dados.atendimentos],
  );

  const prontuarioRecente = useMemo(
    () =>
      [...dados.prontuarios]
        .filter((item) => item.dataAbertura)
        .sort(
          (a, b) =>
            new Date(b.dataAbertura).getTime() -
            new Date(a.dataAbertura).getTime(),
        )[0],
    [dados.prontuarios],
  );

  if (loadingUser || carregando) {
    return (
      <AppShell>
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Carregando painel...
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
        title="Núcleo Jovem Bom de Vida"
        description="Painel de acompanhamento da comunidade"
      />

      {erro && (
        <Alert variant="destructive">
          <AlertDescription>{erro}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 app-section-gap">
        {podeVerDadosClinicos && (
          <StatCard
            title="Pessoas Atendidas"
            value={dados.pacientes.length.toLocaleString("pt-BR")}
            subtitle="Pacientes cadastrados"
            accentColor="#2563eb"
            icon={<Users className="size-5" />}
          />
        )}

        <StatCard
          title="Atendimentos Hoje"
          value={atendimentosHoje.toLocaleString("pt-BR")}
          subtitle="Registros com data de hoje"
          accentColor="#16a34a"
          icon={<ClipboardList className="size-5" />}
        />

        <StatCard
          title="Ações Comunitárias"
          value={dados.acoes.length.toLocaleString("pt-BR")}
          subtitle="Total de ações cadastradas"
          accentColor="#9333ea"
          icon={<HeartHandshake className="size-5" />}
        />

        {podeVerDadosClinicos && (
          <StatCard
            title="Prontuários"
            value={dados.prontuarios.length.toLocaleString("pt-BR")}
            subtitle="Total de prontuários cadastrados"
            accentColor="#ea580c"
            icon={<FileText className="size-5" />}
          />
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 app-section-gap">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Atendimentos nos últimos 7 dias</CardTitle>
          </CardHeader>

          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dadosGrafico}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? "#1f2937" : "#e2e8f0"}
                    vertical={false}
                  />

                  <XAxis
                    dataKey="name"
                    stroke={isDark ? "#94a3b8" : "#64748b"}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />

                  <YAxis
                    width={32}
                    stroke={isDark ? "#94a3b8" : "#64748b"}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />

                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? "#111827" : "#ffffff",
                      borderColor: isDark ? "#334155" : "#e2e8f0",
                      borderRadius: "12px",
                      color: isDark ? "#f8fafc" : "#0f172a",
                    }}
                  />

                  <Area
                    type="monotone"
                    dataKey="value"
                    name="Atendimentos"
                    stroke="#2563eb"
                    fill={isDark ? "#1d4ed8" : "#bfdbfe"}
                    fillOpacity={isDark ? 0.35 : 0.7}
                    strokeWidth={3}
                    isAnimationActive={settings.animations}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Atividades Recentes</CardTitle>
          </CardHeader>

          <CardContent className="flex flex-col gap-3">
            {atendimentoRecente && (
              <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
                <div className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <UserPlus className="size-4" />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {formatarTipoAtendimento(
                      atendimentoRecente.tipoAtendimento,
                    )}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {formatarData(atendimentoRecente.dataAtendimento)}
                  </p>
                </div>
              </div>
            )}

            {podeVerDadosClinicos && prontuarioRecente && (
              <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
                <div className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <FileCheck2 className="size-4" />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    Prontuário aberto
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {formatarData(prontuarioRecente.dataAbertura)}
                  </p>
                </div>
              </div>
            )}

            {!atendimentoRecente &&
              (!podeVerDadosClinicos || !prontuarioRecente) && (
                <p className="text-sm text-muted-foreground">
                  Nenhuma atividade registrada.
                </p>
              )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}