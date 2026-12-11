
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import {
  API_URL,
  fetchWithAuth,
  getWithAuth,
  hasMinRole,
  useCurrentUser,
} from "../../../common";

import { AppShell, PageHeader } from "@/components/AppShell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";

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

type Paciente = {
  id: number;
  pessoaId: number;
  escolaridade?: string | null;
  nomeResponsavel?: string | null;
  telResponsavel?: string | null;
  observacoes?: string | null;
  pessoa: Pessoa;
  prontuario?: Prontuario | null;
};

type Prontuario = {
  id: number;
  pacienteId: number;
  numeroProntuario: string;
  dataAbertura: string;
  tipoSanguineo?: string | null;
  alergias?: string | null;
  obsGerais?: string | null;
};

// ==========================================================
// FUNÇÕES AUXILIARES
// ==========================================================

function toDateInput(value?: string | null): string {
  if (!value) return "";
  return value.slice(0, 10);
}

async function obterMensagemErro(
  response: Response,
  fallback: string,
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

  return fallback;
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

// ==========================================================
// PÁGINA
// ==========================================================

export default function EditarPacientePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const pacienteId = params?.id;

  const {
    user,
    role,
    loading: loadingUser,
  } = useCurrentUser();

  const podeEditar = hasMinRole(role, "PROFESSOR");

  // ========================================================
  // DADOS DO PACIENTE
  // ========================================================

  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");
  const [sexo, setSexo] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [endereco, setEndereco] = useState("");
  const [municipio, setMunicipio] = useState("");
  const [uf, setUf] = useState("");
  const [escolaridade, setEscolaridade] = useState("");
  const [nomeResponsavel, setNomeResponsavel] = useState("");
  const [telResponsavel, setTelResponsavel] = useState("");
  const [observacoes, setObservacoes] = useState("");

  // ========================================================
  // DADOS DO PRONTUÁRIO
  // ========================================================

  const [prontuario, setProntuario] = useState<Prontuario | null>(null);
  const [tipoSanguineo, setTipoSanguineo] = useState("");
  const [alergias, setAlergias] = useState("");
  const [obsGerais, setObsGerais] = useState("");

  // ========================================================
  // ESTADOS
  // ========================================================

  const [carregando, setCarregando] = useState(true);
  const [salvandoPaciente, setSalvandoPaciente] = useState(false);
  const [salvandoProntuario, setSalvandoProntuario] = useState(false);

  const [erro, setErro] = useState<string | null>(null);
  const [sucessoPaciente, setSucessoPaciente] = useState(false);
  const [sucessoProntuario, setSucessoProntuario] = useState(false);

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

  const carregarDados = useCallback(
    async (signal?: AbortSignal) => {
      if (!pacienteId || !/^\d+$/.test(pacienteId)) {
        setErro("Identificador do paciente inválido.");
        setCarregando(false);
        return;
      }

      setCarregando(true);
      setErro(null);

      try {
        const response = await getWithAuth(
          `${API_URL}/pacientes/${pacienteId}`,
          {
            cache: "no-store",
            signal,
          },
        );

        if (response.status === 401) {
          localStorage.removeItem("token");
          window.dispatchEvent(new Event("njbv-auth-updated"));
          router.replace("/login");
          return;
        }

        if (response.status === 403) {
          throw new Error("Você não tem permissão para consultar este paciente.");
        }

        if (!response.ok) {
          throw new Error(
            await obterMensagemErro(
              response,
              "Não foi possível carregar o paciente.",
            ),
          );
        }

        const pacienteData = (await response.json()) as Paciente;

        if (!pacienteData.pessoa) {
          throw new Error(
            "Os dados pessoais vinculados ao paciente não foram encontrados.",
          );
        }

        setNome(pacienteData.pessoa.nome ?? "");
        setCpf(pacienteData.pessoa.cpf ?? "");
        setDataNascimento(toDateInput(pacienteData.pessoa.dataNascimento));
        setSexo(pacienteData.pessoa.sexo ?? "");
        setTelefone(pacienteData.pessoa.telefone ?? "");
        setEmail(pacienteData.pessoa.email ?? "");
        setEndereco(pacienteData.pessoa.endereco ?? "");
        setMunicipio(pacienteData.pessoa.municipio ?? "");
        setUf(pacienteData.pessoa.uf ?? "");
        setEscolaridade(pacienteData.escolaridade ?? "");
        setNomeResponsavel(pacienteData.nomeResponsavel ?? "");
        setTelResponsavel(pacienteData.telResponsavel ?? "");
        setObservacoes(pacienteData.observacoes ?? "");

        // Se o prontuário já vier relacionado ao paciente,
        // não é necessário fazer outra consulta.
        if (pacienteData.prontuario) {
          setProntuario(pacienteData.prontuario);
          setTipoSanguineo(pacienteData.prontuario.tipoSanguineo ?? "");
          setAlergias(pacienteData.prontuario.alergias ?? "");
          setObsGerais(pacienteData.prontuario.obsGerais ?? "");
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
              await obterMensagemErro(
                prontuarioResponse,
                "Não foi possível carregar o prontuário.",
              ),
            );
          }

          const prontuarioData: unknown = await prontuarioResponse.json();
          const registro = extrairProntuario(prontuarioData);

          setProntuario(registro);
          setTipoSanguineo(registro?.tipoSanguineo ?? "");
          setAlergias(registro?.alergias ?? "");
          setObsGerais(registro?.obsGerais ?? "");
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os dados do paciente.",
        );
      } finally {
        setCarregando(false);
      }
    },
    [pacienteId, router],
  );

  useEffect(() => {
    if (loadingUser || !user || !podeEditar) return;

    const controller = new AbortController();

    carregarDados(controller.signal);

    return () => {
      controller.abort();
    };
  }, [loadingUser, user, podeEditar, carregarDados]);

  // ========================================================
  // SALVAR DADOS DO PACIENTE
  // ========================================================

  async function handleSavePaciente(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErro(null);
    setSucessoPaciente(false);

    if (!podeEditar) {
      setErro("Você não tem permissão para editar pacientes.");
      return;
    }

    const cpfNumerico = cpf.replace(/\D/g, "");
    const ufLimpa = uf.trim().toUpperCase();

    if (!nome.trim()) {
      setErro("Informe o nome do paciente.");
      return;
    }

    if (cpfNumerico.length !== 11) {
      setErro("Informe um CPF com 11 dígitos.");
      return;
    }

    if (!dataNascimento) {
      setErro("Informe a data de nascimento.");
      return;
    }

    if (!["M", "F", "OUTRO"].includes(sexo)) {
      setErro("Selecione um sexo válido.");
      return;
    }

    if (ufLimpa && ufLimpa.length !== 2) {
      setErro("A UF deve ter 2 letras.");
      return;
    }

    setSalvandoPaciente(true);

    try {
      const response = await fetchWithAuth(
        `${API_URL}/pacientes/${pacienteId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            nome: nome.trim(),
            cpf: cpfNumerico,
            dataNascimento,
            sexo,
            telefone: telefone.trim(),
            email: email.trim(),
            endereco: endereco.trim(),
            municipio: municipio.trim(),
            uf: ufLimpa,
            escolaridade: escolaridade.trim(),
            nomeResponsavel: nomeResponsavel.trim(),
            telResponsavel: telResponsavel.trim(),
            observacoes: observacoes.trim(),
          }),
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
          await obterMensagemErro(
            response,
            "Não foi possível atualizar os dados do paciente.",
          ),
        );
      }

      setSucessoPaciente(true);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao atualizar o paciente.",
      );
    } finally {
      setSalvandoPaciente(false);
    }
  }

  // ========================================================
  // SALVAR PRONTUÁRIO
  // ========================================================

  async function handleSaveProntuario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErro(null);
    setSucessoProntuario(false);

    if (!podeEditar) {
      setErro("Você não tem permissão para editar prontuários.");
      return;
    }

    if (!prontuario) {
      setErro("Este paciente não possui prontuário cadastrado.");
      return;
    }

    setSalvandoProntuario(true);

    try {
      const response = await fetchWithAuth(
        `${API_URL}/prontuarios/${prontuario.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tipoSanguineo: tipoSanguineo.trim() || null,
            alergias: alergias.trim() || null,
            obsGerais: obsGerais.trim() || null,
          }),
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
          await obterMensagemErro(
            response,
            "Não foi possível atualizar o prontuário.",
          ),
        );
      }

      setSucessoProntuario(true);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao atualizar o prontuário.",
      );
    } finally {
      setSalvandoProntuario(false);
    }
  }

  // ========================================================
  // CARREGAMENTO INICIAL
  // ========================================================

  if (loadingUser || carregando) {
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

  if (!podeEditar) {
    return (
      <AppShell>
        <PageHeader
          title="Editar Paciente"
          description="Atualização dos dados pessoais e do prontuário."
          backHref="/pacientes"
          backLabel="Voltar para pacientes"
        />

        <Alert variant="destructive">
          <AlertTitle>Acesso não autorizado</AlertTitle>
          <AlertDescription>
            Apenas professores e gerentes podem editar dados de pacientes.
          </AlertDescription>
        </Alert>
      </AppShell>
    );
  }

  if (erro && !nome) {
    return (
      <AppShell>
        <PageHeader
          title="Editar Paciente"
          description="Atualização dos dados pessoais e do prontuário."
          backHref="/pacientes"
          backLabel="Voltar para pacientes"
        />

        <Alert variant="destructive">
          <AlertDescription>{erro}</AlertDescription>
        </Alert>
      </AppShell>
    );
  }

  // ========================================================
  // RENDERIZAÇÃO
  // ========================================================

  return (
    <AppShell>
      <PageHeader
        title="Editar Paciente"
        description="Atualize os dados pessoais e o prontuário do paciente."
        backHref={`/pacientes/${pacienteId}`}
        backLabel="Voltar para paciente"
      />

      {erro && (
        <Alert variant="destructive">
          <AlertDescription>
            <strong>Erro: </strong>
            {erro}
          </AlertDescription>
        </Alert>
      )}

      {sucessoPaciente && (
        <Alert variant="success">
          <AlertDescription>
            Dados do paciente atualizados com sucesso.
          </AlertDescription>
        </Alert>
      )}

      {/* ================================================== */}
      {/* DADOS PESSOAIS */}
      {/* ================================================== */}

      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Dados pessoais do paciente</CardTitle>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSavePaciente} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <Label htmlFor="nome">Nome completo *</Label>
              <Input
                id="nome"
                value={nome}
                onChange={(event) => setNome(event.target.value)}
                maxLength={200}
                required
                disabled={salvandoPaciente}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="cpf">CPF *</Label>
                <Input
                  id="cpf"
                  value={cpf}
                  onChange={(event) => setCpf(event.target.value)}
                  maxLength={14}
                  required
                  disabled={salvandoPaciente}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="dataNascimento">Data de nascimento *</Label>
                <Input
                  id="dataNascimento"
                  type="date"
                  value={dataNascimento}
                  onChange={(event) => setDataNascimento(event.target.value)}
                  required
                  disabled={salvandoPaciente}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="sexo">Sexo *</Label>
                <Select
                  id="sexo"
                  value={sexo}
                  onChange={(event) => setSexo(event.target.value)}
                  required
                  disabled={salvandoPaciente}
                >
                  <option value="">Selecione o sexo</option>
                  <option value="F">Feminino</option>
                  <option value="M">Masculino</option>
                  <option value="OUTRO">Outro</option>
                </Select>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="escolaridade">Escolaridade</Label>
                <Input
                  id="escolaridade"
                  value={escolaridade}
                  onChange={(event) => setEscolaridade(event.target.value)}
                  maxLength={80}
                  disabled={salvandoPaciente}
                />
              </div>
            </div>

            <Separator />

            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Contato e endereço
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="telefone">Telefone</Label>
                <Input
                  id="telefone"
                  type="tel"
                  value={telefone}
                  onChange={(event) => setTelefone(event.target.value)}
                  maxLength={20}
                  disabled={salvandoPaciente}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={150}
                  disabled={salvandoPaciente}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="endereco">Endereço</Label>
              <Input
                id="endereco"
                value={endereco}
                onChange={(event) => setEndereco(event.target.value)}
                disabled={salvandoPaciente}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="flex flex-col gap-2 sm:col-span-3">
                <Label htmlFor="municipio">Município</Label>
                <Input
                  id="municipio"
                  value={municipio}
                  onChange={(event) => setMunicipio(event.target.value)}
                  maxLength={100}
                  disabled={salvandoPaciente}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="uf">UF</Label>
                <Input
                  id="uf"
                  value={uf}
                  onChange={(event) =>
                    setUf(event.target.value.toUpperCase())
                  }
                  maxLength={2}
                  disabled={salvandoPaciente}
                />
              </div>
            </div>

            <Separator />

            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Responsável
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="nomeResponsavel">
                  Nome do responsável
                </Label>
                <Input
                  id="nomeResponsavel"
                  value={nomeResponsavel}
                  onChange={(event) =>
                    setNomeResponsavel(event.target.value)
                  }
                  maxLength={200}
                  disabled={salvandoPaciente}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="telResponsavel">
                  Telefone do responsável
                </Label>
                <Input
                  id="telResponsavel"
                  value={telResponsavel}
                  onChange={(event) =>
                    setTelResponsavel(event.target.value)
                  }
                  maxLength={20}
                  disabled={salvandoPaciente}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="observacoes">Observações</Label>
              <Textarea
                id="observacoes"
                value={observacoes}
                onChange={(event) => setObservacoes(event.target.value)}
                rows={4}
                disabled={salvandoPaciente}
              />
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={salvandoPaciente}>
                {salvandoPaciente
                  ? "Salvando..."
                  : "Salvar dados do paciente"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* ================================================== */}
      {/* PRONTUÁRIO */}
      {/* ================================================== */}

      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Dados do prontuário</CardTitle>
        </CardHeader>

        <CardContent>
          {prontuario ? (
            <form
              onSubmit={handleSaveProntuario}
              className="flex flex-col gap-4"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label>Número do prontuário</Label>
                  <Input
                    value={prontuario.numeroProntuario}
                    disabled
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label>Data de abertura</Label>
                  <Input
                    value={toDateInput(prontuario.dataAbertura)}
                    type="date"
                    disabled
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="tipoSanguineo">Tipo sanguíneo</Label>
                <Input
                  id="tipoSanguineo"
                  value={tipoSanguineo}
                  onChange={(event) =>
                    setTipoSanguineo(event.target.value)
                  }
                  maxLength={5}
                  placeholder="Ex.: O+"
                  disabled={salvandoProntuario}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="alergias">Alergias</Label>
                <Textarea
                  id="alergias"
                  value={alergias}
                  onChange={(event) => setAlergias(event.target.value)}
                  rows={3}
                  disabled={salvandoProntuario}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="obsGerais">Observações gerais</Label>
                <Textarea
                  id="obsGerais"
                  value={obsGerais}
                  onChange={(event) => setObsGerais(event.target.value)}
                  rows={4}
                  disabled={salvandoProntuario}
                />
              </div>

              {sucessoProntuario && (
                <Alert variant="success">
                  <AlertDescription>
                    Prontuário atualizado com sucesso.
                  </AlertDescription>
                </Alert>
              )}

              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={salvandoProntuario}
                >
                  {salvandoProntuario
                    ? "Salvando..."
                    : "Salvar prontuário"}
                </Button>
              </div>
            </form>
          ) : (
            <p className="text-sm text-muted-foreground">
              Este paciente ainda não possui prontuário cadastrado.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button variant="secondary" asChild>
          <Link href={`/pacientes/${pacienteId}`}>
            Cancelar
          </Link>
        </Button>
      </div>
    </AppShell>
  );
}
