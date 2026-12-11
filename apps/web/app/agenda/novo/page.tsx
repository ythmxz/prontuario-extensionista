"use client";

import {
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import { useRouter } from "next/navigation";
import Link from "next/link";

import {
  API_URL,
  fetchWithAuth,
  hasMinRole,
  useCurrentUser,
} from "../../common";

import { AppShell, PageHeader } from "@/components/AppShell";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

// ==========================================================
// TIPOS
// ==========================================================

type PacienteOpcao = {
  id: number;
  pessoa?: {
    nome?: string;
    cpf?: string;
  } | null;
};

type AcaoOpcao = {
  id: number;
  titulo: string;
};

type ProfissionalOpcao = {
  id: number;
  nome: string;
};

// ==========================================================
// COMPONENTES AUXILIARES
// ==========================================================

function Campo({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

// ==========================================================
// FUNÇÕES AUXILIARES
// ==========================================================

/**
 * Retorna a data e hora local no formato aceito
 * pelo input datetime-local.
 */
function dataHoraLocal(): string {
  const agora = new Date();

  agora.setMinutes(
    agora.getMinutes() - agora.getTimezoneOffset(),
  );

  return agora.toISOString().slice(0, 16);
}

/**
 * Valida um identificador inteiro positivo.
 */
function validarId(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) {
    return null;
  }

  const numero = Number(value);

  if (!Number.isSafeInteger(numero) || numero <= 0) {
    return null;
  }

  return numero;
}

/**
 * Extrai uma mensagem de erro da API.
 */
async function obterMensagemErro(
  response: Response,
): Promise<string> {
  try {
    const data: unknown = await response.json();

    if (
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
    ) {
      return data.message;
    }
  } catch {
    // Mantém a mensagem padrão.
  }

  return `Erro na requisição (${response.status}).`;
}

/**
 * Extrai uma lista de uma resposta que pode ser
 * um array direto ou um objeto com uma propriedade de coleção.
 */
function extrairLista<T>(
  data: unknown,
  propriedades: string[],
): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }

  if (typeof data !== "object" || data === null) {
    return [];
  }

  const registro = data as Record<string, unknown>;

  for (const propriedade of propriedades) {
    const valor = registro[propriedade];

    if (Array.isArray(valor)) {
      return valor as T[];
    }
  }

  return [];
}

// ==========================================================
// PÁGINA
// ==========================================================

export default function NovoAtendimentoPage() {
  const router = useRouter();

  const {
    user,
    role,
    loading: loadingUser,
  } = useCurrentUser();

  const podeCadastrar = hasMinRole(role, "PROFESSOR");

  // ========================================================
  // DADOS AUXILIARES
  // ========================================================

  const [pacientes, setPacientes] = useState<PacienteOpcao[]>([]);
  const [acoes, setAcoes] = useState<AcaoOpcao[]>([]);
  const [profissionais, setProfissionais] = useState<ProfissionalOpcao[]>([]);

  // ========================================================
  // CAMPOS DO FORMULÁRIO
  // ========================================================

  const [pacienteId, setPacienteId] = useState("");
  const [acaoId, setAcaoId] = useState("");
  const [profissionalId, setProfissionalId] = useState("");

  const [tipoAtendimento, setTipoAtendimento] = useState("");

  const [dataAtendimento, setDataAtendimento] = useState(dataHoraLocal);
  const [retornoPrevisto, setRetornoPrevisto] = useState("");

  const [motivoConsulta, setMotivoConsulta] = useState("");
  const [hipoteseDiagnostica, setHipoteseDiagnostica] = useState("");
  const [conduta, setConduta] = useState("");

  // ========================================================
  // ESTADOS DA PÁGINA
  // ========================================================

  const [carregando, setCarregando] = useState(true);
  const [loading, setLoading] = useState(false);

  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  // ========================================================
  // AUTENTICAÇÃO E AUTORIZAÇÃO
  // ========================================================

  useEffect(() => {
    if (loadingUser) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (!podeCadastrar) {
      router.replace("/agenda");
    }
  }, [loadingUser, user, podeCadastrar, router]);

  // ========================================================
  // CARREGAMENTO DOS DADOS AUXILIARES
  // ========================================================

  useEffect(() => {
    if (loadingUser) {
      return;
    }

    if (!user || !podeCadastrar) {
      setCarregando(false);
      return;
    }

    let active = true;

    const controller = new AbortController();

    async function carregarOpcoes() {
      setCarregando(true);
      setErro(null);

      try {
        const responses = await Promise.all([
          fetchWithAuth(`${API_URL}/pacientes`, {
            cache: "no-store",
            signal: controller.signal,
          }),

          fetchWithAuth(`${API_URL}/acoes-extensionistas`, {
            cache: "no-store",
            signal: controller.signal,
          }),

          fetchWithAuth(`${API_URL}/atendimentos/profissionais`, {
            cache: "no-store",
            signal: controller.signal,
          }),
        ]);

        const respostaExpirada = responses.some(
          (response) => response.status === 401,
        );

        if (respostaExpirada) {
          localStorage.removeItem("token");

          window.dispatchEvent(
            new Event("njbv-auth-updated"),
          );

          router.replace("/login");
          return;
        }

        const respostaSemPermissao = responses.find(
          (response) => response.status === 403,
        );

        if (respostaSemPermissao) {
          throw new Error(
            "Você não tem permissão para consultar os dados necessários ao atendimento.",
          );
        }

        const respostaInvalida = responses.find(
          (response) => !response.ok,
        );

        if (respostaInvalida) {
          throw new Error(
            await obterMensagemErro(respostaInvalida),
          );
        }

        const [
          pacientesData,
          acoesData,
          profissionaisData,
        ] = await Promise.all(
          responses.map((response) => response.json()),
        );

        if (!active) return;

        const novosPacientes = extrairLista<PacienteOpcao>(
          pacientesData,
          ["pacientes"],
        );

        const novasAcoes = extrairLista<AcaoOpcao>(
          acoesData,
          ["acoes"],
        );

        const novosProfissionais = extrairLista<ProfissionalOpcao>(
          profissionaisData,
          ["profissionais", "pessoas"],
        );

        setPacientes(novosPacientes);
        setAcoes(novasAcoes);
        setProfissionais(novosProfissionais);

        if (
          novosPacientes.length === 0 ||
          novasAcoes.length === 0 ||
          novosProfissionais.length === 0
        ) {
          setErro(
            "Não existem pacientes, ações ou profissionais disponíveis para registrar o atendimento. Verifique os cadastros.",
          );
        }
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
              : "Não foi possível carregar os dados do formulário.",
          );
        }
      } finally {
        if (active) {
          setCarregando(false);
        }
      }
    }

    carregarOpcoes();

    return () => {
      active = false;
      controller.abort();
    };
  }, [loadingUser, user, podeCadastrar, router]);

  // ========================================================
  // CADASTRO DO ATENDIMENTO
  // ========================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!user) {
      router.replace("/login");
      return;
    }

    if (!podeCadastrar) {
      router.replace("/agenda");
      return;
    }

    setLoading(true);
    setErro(null);
    setSucesso(false);

    try {
      // ----------------------------------------------
      // VALIDAÇÃO DOS CAMPOS
      // ----------------------------------------------

      const paciente = validarId(pacienteId);
      const acao = validarId(acaoId);
      const profissional = validarId(profissionalId);

      if (paciente === null) {
        throw new Error("Selecione um paciente válido.");
      }

      if (acao === null) {
        throw new Error("Selecione uma ação válida.");
      }

      if (profissional === null) {
        throw new Error("Selecione um profissional válido.");
      }

      if (!pacientes.some((item) => item.id === paciente)) {
        throw new Error("O paciente selecionado não existe.");
      }

      if (!acoes.some((item) => item.id === acao)) {
        throw new Error("A ação selecionada não existe.");
      }

      if (!profissionais.some((item) => item.id === profissional)) {
        throw new Error("O profissional selecionado não existe.");
      }

      if (
        ![
          "CONSULTA",
          "TRIAGEM",
          "ORIENTACAO",
          "ACOMPANHAMENTO",
          "OUTRO",
        ].includes(tipoAtendimento)
      ) {
        throw new Error("Selecione um tipo de atendimento válido.");
      }

      if (!dataAtendimento) {
        throw new Error("Informe a data e hora do atendimento.");
      }

      const dataAtendimentoDate = new Date(dataAtendimento);

      if (Number.isNaN(dataAtendimentoDate.getTime())) {
        throw new Error("A data do atendimento é inválida.");
      }

      if (retornoPrevisto && !/^\d{4}-\d{2}-\d{2}$/.test(retornoPrevisto)) {
        throw new Error("A data de retorno é inválida.");
      }

      if (
        retornoPrevisto &&
        retornoPrevisto < dataAtendimento.slice(0, 10)
      ) {
        throw new Error(
          "A data de retorno não pode ser anterior à data do atendimento.",
        );
      }

      if (!motivoConsulta.trim()) {
        throw new Error("Informe o motivo da consulta.");
      }

      // ----------------------------------------------
      // PAYLOAD
      // ----------------------------------------------

      const payload = {
        pacienteId: paciente,
        acaoId: acao,
        profissionalId: profissional,

        tipoAtendimento,

        dataAtendimento: dataAtendimentoDate.toISOString(),

        retornoPrevisto: retornoPrevisto || null,

        motivoConsulta: motivoConsulta.trim(),

        hipoteseDiagnostica:
          hipoteseDiagnostica.trim() || null,

        conduta: conduta.trim() || null,
      };

      // ----------------------------------------------
      // REQUISIÇÃO
      // ----------------------------------------------

      const response = await fetchWithAuth(
        `${API_URL}/atendimentos`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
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

      if (response.status === 403) {
        throw new Error(
          "Você não tem permissão para cadastrar atendimentos.",
        );
      }

      if (!response.ok) {
        throw new Error(
          await obterMensagemErro(response),
        );
      }

      setSucesso(true);

      router.push("/agenda");
      router.refresh();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro desconhecido ao cadastrar o atendimento.",
      );
    } finally {
      setLoading(false);
    }
  }

  // ========================================================
  // RENDERIZAÇÃO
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

  if (!user || !podeCadastrar) {
    return null;
  }

  return (
    <AppShell>
      <PageHeader
        title="Novo Atendimento"
        description="Preencha os dados abaixo para registrar um novo atendimento."
        backHref="/agenda"
        backLabel="Voltar para agenda"
      />

      {erro && (
        <Alert variant="destructive">
          <AlertTitle>Não foi possível continuar</AlertTitle>

          <AlertDescription>
            {erro}
          </AlertDescription>
        </Alert>
      )}

      {sucesso && (
        <Alert>
          <AlertDescription>
            Atendimento cadastrado com sucesso!
          </AlertDescription>
        </Alert>
      )}

      <Card className="max-w-3xl">
        <CardContent>
          {carregando ? (
            <p className="text-sm text-muted-foreground">
              Carregando pacientes, ações e profissionais...
            </p>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-4"
            >
              {/* PACIENTE E AÇÃO */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Campo label="Paciente *" htmlFor="paciente">
                  <Select
                    id="paciente"
                    value={pacienteId}
                    onChange={(event) =>
                      setPacienteId(event.target.value)
                    }
                    disabled={loading || pacientes.length === 0}
                    required
                  >
                    <option value="">
                      Selecione o paciente
                    </option>

                    {pacientes.map((paciente) => (
                      <option
                        key={paciente.id}
                        value={paciente.id}
                      >
                        {paciente.pessoa?.nome ?? "Nome não informado"}
                        {paciente.pessoa?.cpf
                          ? ` — ${paciente.pessoa.cpf}`
                          : ""}
                      </option>
                    ))}
                  </Select>
                </Campo>

                <Campo label="Ação *" htmlFor="acao">
                  <Select
                    id="acao"
                    value={acaoId}
                    onChange={(event) =>
                      setAcaoId(event.target.value)
                    }
                    disabled={loading || acoes.length === 0}
                    required
                  >
                    <option value="">
                      Selecione a ação
                    </option>

                    {acoes.map((acao) => (
                      <option
                        key={acao.id}
                        value={acao.id}
                      >
                        {acao.titulo}
                      </option>
                    ))}
                  </Select>
                </Campo>
              </div>

              {/* PROFISSIONAL E TIPO */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Campo
                  label="Profissional *"
                  htmlFor="profissional"
                >
                  <Select
                    id="profissional"
                    value={profissionalId}
                    onChange={(event) =>
                      setProfissionalId(event.target.value)
                    }
                    disabled={loading || profissionais.length === 0}
                    required
                  >
                    <option value="">
                      Selecione o profissional
                    </option>

                    {profissionais.map((profissional) => (
                      <option
                        key={profissional.id}
                        value={profissional.id}
                      >
                        {profissional.nome}
                      </option>
                    ))}
                  </Select>
                </Campo>

                <Campo
                  label="Tipo de atendimento *"
                  htmlFor="tipoAtendimento"
                >
                  <Select
                    id="tipoAtendimento"
                    value={tipoAtendimento}
                    onChange={(event) =>
                      setTipoAtendimento(event.target.value)
                    }
                    disabled={loading}
                    required
                  >
                    <option value="">Selecione o tipo</option>
                    <option value="CONSULTA">Consulta</option>
                    <option value="TRIAGEM">Triagem</option>
                    <option value="ORIENTACAO">Orientação</option>
                    <option value="ACOMPANHAMENTO">
                      Acompanhamento
                    </option>
                    <option value="OUTRO">Outro</option>
                  </Select>
                </Campo>
              </div>

              {/* DATAS */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Campo
                  label="Data e hora *"
                  htmlFor="dataAtendimento"
                >
                  <Input
                    id="dataAtendimento"
                    type="datetime-local"
                    value={dataAtendimento}
                    onChange={(event) =>
                      setDataAtendimento(event.target.value)
                    }
                    disabled={loading}
                    required
                  />
                </Campo>

                <Campo
                  label="Retorno previsto"
                  htmlFor="retornoPrevisto"
                >
                  <Input
                    id="retornoPrevisto"
                    type="date"
                    value={retornoPrevisto}
                    min={dataAtendimento.slice(0, 10)}
                    onChange={(event) =>
                      setRetornoPrevisto(event.target.value)
                    }
                    disabled={loading}
                  />
                </Campo>
              </div>

              {/* MOTIVO */}
              <Campo
                label="Motivo da consulta *"
                htmlFor="motivoConsulta"
              >
                <Textarea
                  id="motivoConsulta"
                  value={motivoConsulta}
                  onChange={(event) =>
                    setMotivoConsulta(event.target.value)
                  }
                  rows={3}
                  required
                  disabled={loading}
                />
              </Campo>

              {/* HIPÓTESE DIAGNÓSTICA */}
              <Campo
                label="Hipótese diagnóstica"
                htmlFor="hipoteseDiagnostica"
              >
                <Textarea
                  id="hipoteseDiagnostica"
                  value={hipoteseDiagnostica}
                  onChange={(event) =>
                    setHipoteseDiagnostica(event.target.value)
                  }
                  rows={3}
                  disabled={loading}
                />
              </Campo>

              {/* CONDUTA */}
              <Campo
                label="Conduta"
                htmlFor="conduta"
              >
                <Textarea
                  id="conduta"
                  value={conduta}
                  onChange={(event) =>
                    setConduta(event.target.value)
                  }
                  rows={3}
                  disabled={loading}
                />
              </Campo>

              {/* BOTÕES */}
              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <Button
                  asChild
                  variant="secondary"
                  disabled={loading}
                >
                  <Link href="/agenda">
                    Cancelar
                  </Link>
                </Button>

                <Button
                  type="submit"
                  disabled={
                    loading ||
                    carregando ||
                    pacientes.length === 0 ||
                    acoes.length === 0 ||
                    profissionais.length === 0
                  }
                >
                  {loading
                    ? "Cadastrando..."
                    : "Cadastrar atendimento"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}