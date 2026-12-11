
"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Pencil,
  Trash2,
  FileText,
  User,
  CalendarDays,
} from "lucide-react";

import {
  API_URL,
  fetchWithAuth,
  getWithAuth,
  hasMinRole,
  useCurrentUser,
} from "../../common";

import { AppShell, PageHeader } from "@/components/AppShell";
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

// ==========================================================
// TIPOS
// ==========================================================

type Pessoa = {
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

type Atendimento = {
  id: number;
  dataAtendimento: string;
  tipoAtendimento: string;
  motivoConsulta: string;
  hipoteseDiagnostica?: string | null;
  conduta?: string | null;
};

type Prontuario = {
  id: number;
  numeroProntuario: string;
  dataAbertura: string;
  tipoSanguineo?: string | null;
  alergias?: string | null;
  obsGerais?: string | null;
  atendimentos?: Atendimento[];
};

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
  pessoa: Pessoa;
  participacoes?: Participacao[];
  prontuario?: Prontuario | null;
};

// ==========================================================
// FUNÇÕES AUXILIARES
// ==========================================================

function formatarData(data?: string | null): string {
  if (!data) return "Não informada";

  const valor = new Date(data);

  if (Number.isNaN(valor.getTime())) return data;

  return valor.toLocaleDateString("pt-BR", {
    timeZone: "UTC",
  });
}

function formatarDataHora(data?: string | null): string {
  if (!data) return "Não informada";

  const valor = new Date(data);

  if (Number.isNaN(valor.getTime())) return data;

  return valor.toLocaleString("pt-BR");
}

function formatarSexo(sexo?: string | null): string {
  switch (sexo) {
    case "M":
      return "Masculino";
    case "F":
      return "Feminino";
    case "OUTRO":
      return "Outro";
    default:
      return "Não informado";
  }
}

function formatarFrequencia(frequencia: string): string {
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

function formatarStatus(status: string): string {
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

function formatarTipoAtendimento(tipo: string): string {
  switch (tipo) {
    case "CONSULTA":
      return "Consulta";
    case "TRIAGEM":
      return "Triagem";
    case "ORIENTACAO":
      return "Orientação";
    case "ACOMPANHAMENTO":
      return "Acompanhamento";
    case "OUTRO":
      return "Outro";
    default:
      return tipo;
  }
}

function extrairProntuario(data: unknown): Prontuario | null {
  if (Array.isArray(data)) {
    return (data[0] as Prontuario | undefined) ?? null;
  }

  if (typeof data !== "object" || data === null) {
    return null;
  }

  const registro = data as Record<string, unknown>;

  if (
    "prontuarios" in registro &&
    Array.isArray(registro.prontuarios)
  ) {
    return (registro.prontuarios[0] as Prontuario | undefined) ?? null;
  }

  if ("id" in registro && "numeroProntuario" in registro) {
    return registro as unknown as Prontuario;
  }

  return null;
}

async function obterMensagemErro(
  response: Response,
): Promise<string> {
  try {
    const data = await response.json();

    if (typeof data?.message === "string") {
      return data.message;
    }
  } catch {
    // Usa mensagem padrão.
  }

  return `Erro na requisição (${response.status}).`;
}

// ==========================================================
// COMPONENTE DE INFORMAÇÃO
// ==========================================================

function Info({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <div className="min-w-0 rounded-xl bg-muted/60 px-3.5 py-2.5">
      <p className="text-xs font-semibold text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 break-words text-sm text-foreground">
        {value || "Não informado"}
      </p>
    </div>
  );
}

// ==========================================================
// PÁGINA
// ==========================================================

export default function DetalhesPacientePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const pacienteId = params?.id;

  const {
    user,
    role,
    loading: loadingUser,
  } = useCurrentUser();

  const podeEditar = hasMinRole(role, "PROFESSOR");
  const podeExcluir = role === "GERENTE";

  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [prontuario, setProntuario] = useState<Prontuario | null>(null);

  const [loading, setLoading] = useState(true);
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  // ========================================================
  // AUTENTICAÇÃO
  // ========================================================

  useEffect(() => {
    if (!loadingUser && !user) {
      router.replace("/login");
    }
  }, [loadingUser, user, router]);

  // ========================================================
  // CARREGAMENTO DOS DADOS
  // ========================================================

  const carregarPaciente = useCallback(
    async (signal?: AbortSignal) => {
      if (!pacienteId || !/^\d+$/.test(pacienteId)) {
        setErro("Identificador do paciente inválido.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setErro(null);

      try {
        const pacienteResponse = await getWithAuth(
          `${API_URL}/pacientes/${pacienteId}`,
          {
            cache: "no-store",
            signal,
          },
        );

        if (pacienteResponse.status === 401) {
          localStorage.removeItem("token");
          window.dispatchEvent(new Event("njbv-auth-updated"));
          router.replace("/login");
          return;
        }

        if (!pacienteResponse.ok) {
          throw new Error(
            await obterMensagemErro(pacienteResponse),
          );
        }

        const pacienteData =
          (await pacienteResponse.json()) as Paciente;

        setPaciente(pacienteData);

        // O prontuário também pode estar incluído na resposta do paciente.
        if (pacienteData.prontuario) {
          setProntuario(pacienteData.prontuario);
        } else {
          const prontuarioResponse = await getWithAuth(
            `${API_URL}/prontuarios?pacienteId=${pacienteId}`,
            {
              cache: "no-store",
              signal,
            },
          );

          if (prontuarioResponse.status === 401) {
            localStorage.removeItem("token");
            window.dispatchEvent(new Event("njbv-auth-updated"));
            router.replace("/login");
            return;
          }

          if (!prontuarioResponse.ok) {
            throw new Error(
              await obterMensagemErro(prontuarioResponse),
            );
          }

          const prontuarioData: unknown =
            await prontuarioResponse.json();

          setProntuario(extrairProntuario(prontuarioData));
        }
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os dados do paciente.",
        );
      } finally {
        setLoading(false);
      }
    },
    [pacienteId, router],
  );

  useEffect(() => {
    if (loadingUser || !user) return;

    const controller = new AbortController();

    carregarPaciente(controller.signal);

    return () => {
      controller.abort();
    };
  }, [loadingUser, user, carregarPaciente]);

  // ========================================================
  // EXCLUSÃO DO PACIENTE
  // ========================================================

  async function handleExcluir() {
    if (!podeExcluir || !paciente) return;

    const confirmar = window.confirm(
      `Tem certeza de que deseja excluir o paciente ${paciente.pessoa.nome}?`,
    );

    if (!confirmar) return;

    setExcluindo(true);
    setErro(null);

    try {
      const response = await fetchWithAuth(
        `${API_URL}/pacientes/${paciente.id}`,
        {
          method: "DELETE",
        },
      );

      if (response.status === 401) {
        localStorage.removeItem("token");
        window.dispatchEvent(new Event("njbv-auth-updated"));
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(
          await obterMensagemErro(response),
        );
      }

      router.push("/pacientes");
      router.refresh();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Não foi possível excluir o paciente.",
      );
    } finally {
      setExcluindo(false);
    }
  }

  // ========================================================
  // CARREGAMENTO INICIAL
  // ========================================================

  if (loadingUser || loading) {
    return (
      <AppShell>
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Carregando dados do paciente...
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
  // ERRO OU PACIENTE NÃO ENCONTRADO
  // ========================================================

  if (erro && !paciente) {
    return (
      <AppShell>
        <PageHeader
          title="Paciente"
          description="Detalhes do cadastro do paciente."
          backHref="/pacientes"
          backLabel="Voltar para pacientes"
        />

        <Alert variant="destructive">
          <AlertTitle>Não foi possível carregar o paciente</AlertTitle>
          <AlertDescription>{erro}</AlertDescription>
        </Alert>

        <Button
          variant="outline"
          onClick={() => router.push("/pacientes")}
        >
          <ArrowLeft className="size-4" />
          Voltar para pacientes
        </Button>
      </AppShell>
    );
  }

  if (!paciente) {
    return null;
  }

  // ========================================================
  // RENDERIZAÇÃO
  // ========================================================

  return (
    <AppShell>
      <PageHeader
        title="Detalhes do Paciente"
        description="Informações pessoais, participações e prontuário."
        backHref="/pacientes"
        backLabel="Voltar para pacientes"
        action={
          <div className="flex flex-wrap gap-2">
            {podeEditar && (
              <Button variant="outline" asChild>
                <Link href={`/pacientes/${paciente.id}/editar`}>
                  <Pencil className="size-4" />
                  Editar
                </Link>
              </Button>
            )}

            {podeExcluir && (
              <Button
                variant="destructive"
                onClick={handleExcluir}
                disabled={excluindo}
              >
                <Trash2 className="size-4" />
                {excluindo ? "Excluindo..." : "Excluir"}
              </Button>
            )}
          </div>
        }
      />

      {erro && (
        <Alert variant="destructive">
          <AlertDescription>{erro}</AlertDescription>
        </Alert>
      )}

      {/* ================================================== */}
      {/* DADOS PESSOAIS */}
      {/* ================================================== */}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5">
            <User className="size-5 text-primary" />
            Dados pessoais
          </CardTitle>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Avatar
              fallback={
                paciente.pessoa.nome.charAt(0).toUpperCase()
              }
            />

            <div>
              <h2 className="font-semibold text-foreground">
                {paciente.pessoa.nome}
              </h2>
              <p className="text-xs text-muted-foreground">
                CPF: {paciente.pessoa.cpf}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Info
              label="Data de nascimento"
              value={formatarData(paciente.pessoa.dataNascimento)}
            />

            <Info
              label="Sexo"
              value={formatarSexo(paciente.pessoa.sexo)}
            />

            <Info
              label="Telefone"
              value={paciente.pessoa.telefone}
            />

            <Info
              label="E-mail"
              value={paciente.pessoa.email}
            />

            <Info
              label="Endereço"
              value={paciente.pessoa.endereco}
            />

            <Info
              label="Município"
              value={[
                paciente.pessoa.municipio,
                paciente.pessoa.uf,
              ]
                .filter(Boolean)
                .join(" - ")}
            />

            <Info
              label="Escolaridade"
              value={paciente.escolaridade}
            />
          </div>
        </CardContent>
      </Card>

      {/* ================================================== */}
      {/* RESPONSÁVEL */}
      {/* ================================================== */}

      {(paciente.nomeResponsavel || paciente.telResponsavel) && (
        <Card>
          <CardHeader>
            <CardTitle>Responsável</CardTitle>
          </CardHeader>

          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Info
              label="Nome do responsável"
              value={paciente.nomeResponsavel}
            />

            <Info
              label="Telefone do responsável"
              value={paciente.telResponsavel}
            />
          </CardContent>
        </Card>
      )}

      {/* ================================================== */}
      {/* PRONTUÁRIO */}
      {/* ================================================== */}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5">
            <FileText className="size-5 text-primary" />
            Prontuário
          </CardTitle>
        </CardHeader>

        <CardContent>
          {prontuario ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Info
                  label="Número do prontuário"
                  value={prontuario.numeroProntuario}
                />

                <Info
                  label="Data de abertura"
                  value={formatarData(prontuario.dataAbertura)}
                />

                <Info
                  label="Tipo sanguíneo"
                  value={prontuario.tipoSanguineo}
                />
              </div>

              <Info
                label="Alergias"
                value={prontuario.alergias}
              />

              <Info
                label="Observações gerais"
                value={prontuario.obsGerais}
              />

              <div>
                <Button variant="outline" asChild>
                  <Link href={`/prontuarios/${prontuario.id}`}>
                    Consultar prontuário completo
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Este paciente ainda não possui prontuário cadastrado.
            </p>
          )}
        </CardContent>
      </Card>

      {/* ================================================== */}
      {/* PARTICIPAÇÕES */}
      {/* ================================================== */}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2.5">
            <CalendarDays className="size-5 text-primary" />
            Participações em ações extensionistas
          </CardTitle>
        </CardHeader>

        <CardContent>
          {!paciente.participacoes ||
          paciente.participacoes.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma participação cadastrada.
            </p>
          ) : (
            <div className="flex flex-col divide-y divide-border">
              {paciente.participacoes.map((participacao) => (
                <div
                  key={participacao.id}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-foreground">
                      {participacao.acao.titulo}
                    </p>

                    <Badge variant="secondary">
                      {formatarStatus(participacao.acao.status)}
                    </Badge>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Data da participação:{" "}
                    {formatarData(participacao.dataParticipacao)}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    Frequência:{" "}
                    {formatarFrequencia(participacao.frequencia)}
                  </p>

                  {participacao.observacoes && (
                    <p className="text-xs text-muted-foreground">
                      Observações: {participacao.observacoes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
