
"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import {
  API_URL,
  fetchWithAuth,
} from "../../common";

import { AppShell, PageHeader } from "@/components/AppShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
  pessoa: {
    nome: string;
    cpf: string;
  };
};

type ProntuarioResumo = {
  pacienteId: number;
};

// ==========================================================
// COMPONENTE DE CAMPO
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
// BUSCAR LISTAS COM AUTENTICAÇÃO
// ==========================================================

async function buscarLista<T>(caminho: string): Promise<T[]> {
  const response = await fetchWithAuth(`${API_URL}${caminho}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `Erro ao carregar dados (${caminho}): ${response.status} ${response.statusText}`,
    );
  }

  const data: unknown = await response.json();

  if (Array.isArray(data)) {
    return data as T[];
  }

  return [];
}

// ==========================================================
// PÁGINA DE NOVO PRONTUÁRIO
// ==========================================================

export default function NovoProntuarioPage() {
  const router = useRouter();

  const [pacientes, setPacientes] = useState<PacienteOpcao[]>([]);

  const [pacienteId, setPacienteId] = useState("");
  const [numeroProntuario, setNumeroProntuario] = useState("");
  const [dataAbertura, setDataAbertura] = useState("");
  const [tipoSanguineo, setTipoSanguineo] = useState("");
  const [alergias, setAlergias] = useState("");
  const [obsGerais, setObsGerais] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  // ========================================================
  // CARREGAR PACIENTES DISPONÍVEIS
  // ========================================================

  useEffect(() => {
    let active = true;

    async function carregarOpcoes() {
      try {
        setCarregando(true);
        setErro(null);

        const [listaPacientes, listaProntuarios] =
          await Promise.all([
            buscarLista<PacienteOpcao>("/pacientes"),
            buscarLista<ProntuarioResumo>("/prontuarios"),
          ]);

        if (!active) return;

        // Identifica os pacientes que já possuem prontuário.
        const comProntuario = new Set(
          listaProntuarios.map((prontuario) => prontuario.pacienteId),
        );

        // Mantém somente pacientes sem prontuário.
        const disponiveis = listaPacientes.filter(
          (paciente) => !comProntuario.has(paciente.id),
        );

        setPacientes(disponiveis);
      } catch (error) {
        if (!active) return;

        console.error(
          "Erro ao carregar opções do prontuário:",
          error,
        );

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os dados do formulário.",
        );
      } finally {
        if (active) {
          setCarregando(false);
        }
      }
    }

    carregarOpcoes();

    return () => {
      active = false;
    };
  }, []);

  // ========================================================
  // CADASTRAR PRONTUÁRIO
  // ========================================================

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setErro(null);
    setSucesso(false);

    try {
      if (!pacienteId) {
        throw new Error("Selecione o paciente.");
      }

      // Envia o cadastro com o token JWT.
      const response = await fetchWithAuth(
        `${API_URL}/prontuarios`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pacienteId: Number(pacienteId),
            numeroProntuario,
            dataAbertura: dataAbertura || undefined,
            tipoSanguineo: tipoSanguineo || undefined,
            alergias,
            obsGerais,
          }),
        },
      );

      if (!response.ok) {
        let mensagem = "Não foi possível cadastrar o prontuário.";

        try {
          const resposta = (await response.json()) as {
            message?: string;
          };

          if (resposta?.message) {
            mensagem = resposta.message;
          } else if (response.status === 401) {
            mensagem = "Sua sessão expirou. Entre novamente no sistema.";
          } else if (response.status === 403) {
            mensagem = "Você não tem permissão para cadastrar prontuários.";
          }
        } catch {
          // Mantém a mensagem padrão.
        }

        throw new Error(mensagem);
      }

      setSucesso(true);

      // Redireciona após o cadastro.
      window.setTimeout(() => {
        router.push("/prontuarios");
        router.refresh();
      }, 500);
    } catch (error) {
      console.error(
        "Erro ao cadastrar prontuário:",
        error,
      );

      setErro(
        error instanceof Error
          ? error.message
          : "Erro desconhecido ao cadastrar o prontuário.",
      );
    } finally {
      setLoading(false);
    }
  }

  // ========================================================
  // INTERFACE
  // ========================================================

  return (
    <AppShell>
      <PageHeader
        title="Novo Prontuário"
        description="Preencha os dados abaixo para abrir um novo prontuário."
        backHref="/prontuarios"
        backLabel="Voltar para prontuários"
      />

      {/* MENSAGEM DE ERRO */}
      {erro && (
        <Alert variant="destructive">
          <AlertDescription>
            <strong>Erro: </strong>
            {erro}
          </AlertDescription>
        </Alert>
      )}

      {/* MENSAGEM DE SUCESSO */}
      {sucesso && (
        <Alert variant="success">
          <AlertDescription>
            Prontuário cadastrado com sucesso! Redirecionando...
          </AlertDescription>
        </Alert>
      )}

      {/* FORMULÁRIO */}
      <Card className="max-w-3xl">
        <CardContent>
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
          >
            {/* PACIENTE */}
            <Campo
              label="Paciente *"
              htmlFor="paciente"
            >
              <Select
                id="paciente"
                value={pacienteId}
                onChange={(e) => setPacienteId(e.target.value)}
                disabled={carregando || loading || pacientes.length === 0}
                required
              >
                <option value="">
                  {carregando
                    ? "Carregando..."
                    : pacientes.length === 0
                      ? "Todos os pacientes já possuem prontuário"
                      : "Selecione o paciente"}
                </option>

                {pacientes.map((paciente) => (
                  <option
                    key={paciente.id}
                    value={paciente.id}
                  >
                    {paciente.pessoa.nome} — {paciente.pessoa.cpf}
                  </option>
                ))}
              </Select>
            </Campo>

            {/* NÚMERO E DATA */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Campo
                label="Número do prontuário"
                htmlFor="numeroProntuario"
              >
                <Input
                  id="numeroProntuario"
                  type="text"
                  value={numeroProntuario}
                  onChange={(e) =>
                    setNumeroProntuario(e.target.value)
                  }
                  placeholder="Gerado automaticamente se vazio"
                  maxLength={30}
                  disabled={loading}
                />
              </Campo>

              <Campo
                label="Data de abertura"
                htmlFor="dataAbertura"
              >
                <Input
                  id="dataAbertura"
                  type="date"
                  value={dataAbertura}
                  onChange={(e) =>
                    setDataAbertura(e.target.value)
                  }
                  disabled={loading}
                />
              </Campo>
            </div>

            {/* TIPO SANGUÍNEO */}
            <Campo
              label="Tipo sanguíneo"
              htmlFor="tipoSanguineo"
            >
              <Select
                id="tipoSanguineo"
                value={tipoSanguineo}
                onChange={(e) =>
                  setTipoSanguineo(e.target.value)
                }
                disabled={loading}
              >
                <option value="">Não informado</option>

                {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(
                  (tipo) => (
                    <option
                      key={tipo}
                      value={tipo}
                    >
                      {tipo}
                    </option>
                  ),
                )}
              </Select>
            </Campo>

            {/* ALERGIAS */}
            <Campo
              label="Alergias"
              htmlFor="alergias"
            >
              <Textarea
                id="alergias"
                value={alergias}
                onChange={(e) =>
                  setAlergias(e.target.value)
                }
                rows={3}
                disabled={loading}
              />
            </Campo>

            {/* OBSERVAÇÕES */}
            <Campo
              label="Observações gerais"
              htmlFor="obsGerais"
            >
              <Textarea
                id="obsGerais"
                value={obsGerais}
                onChange={(e) =>
                  setObsGerais(e.target.value)
                }
                rows={4}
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
                <Link href="/prontuarios">
                  Cancelar
                </Link>
              </Button>

              <Button
                type="submit"
                disabled={
                  loading ||
                  carregando ||
                  pacientes.length === 0 ||
                  !pacienteId
                }
              >
                {loading
                  ? "Cadastrando..."
                  : "Cadastrar Prontuário"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </AppShell>
  );
}
