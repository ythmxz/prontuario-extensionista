
"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  API_URL,
  fetchWithAuth,
  useCurrentUser,
} from "../../common";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";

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

export default function NovoPacientePage() {
  const router = useRouter();

  const {
    user,
    loading: loadingUser,
  } = useCurrentUser();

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

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  // Redireciona usuários não autenticados.
  useEffect(() => {
    if (!loadingUser && !user) {
      router.replace("/login");
    }
  }, [loadingUser, user, router]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!user) {
      router.replace("/login");
      return;
    }

    setLoading(true);
    setErro(null);
    setSucesso(false);

    try {
      if (!nome.trim()) {
        throw new Error("Informe o nome do paciente.");
      }

      if (nome.trim().length > 200) {
        throw new Error("O nome deve ter no máximo 200 caracteres.");
      }

      const cpfNumerico = cpf.replace(/\D/g, "");

      if (cpfNumerico.length !== 11) {
        throw new Error("Informe um CPF com 11 dígitos.");
      }

      if (!dataNascimento) {
        throw new Error("Informe a data de nascimento.");
      }

      const dataNascimentoValida = new Date(
        `${dataNascimento}T00:00:00`,
      );

      if (Number.isNaN(dataNascimentoValida.getTime())) {
        throw new Error("Informe uma data de nascimento válida.");
      }

      if (!["M", "F", "OUTRO"].includes(sexo)) {
        throw new Error("Selecione um sexo válido.");
      }

      const ufLimpa = uf.trim().toUpperCase();

      if (ufLimpa && ufLimpa.length !== 2) {
        throw new Error("A UF deve ter 2 letras.");
      }

      const response = await fetchWithAuth(
        `${API_URL}/pacientes`,
        {
          method: "POST",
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

        window.dispatchEvent(
          new Event("njbv-auth-updated"),
        );

        router.replace("/login");
        return;
      }

      if (!response.ok) {
        let mensagem = "Não foi possível cadastrar o paciente.";

        try {
          const resposta = await response.json();

          if (typeof resposta?.message === "string") {
            mensagem = resposta.message;
          }
        } catch {
          // Mantém a mensagem padrão.
        }

        throw new Error(mensagem);
      }

      setSucesso(true);

      router.push("/pacientes");
      router.refresh();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro desconhecido ao cadastrar o paciente.",
      );
    } finally {
      setLoading(false);
    }
  }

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
        title="Novo Paciente"
        description="Preencha os dados abaixo para cadastrar um novo paciente."
        backHref="/pacientes"
        backLabel="Voltar para pacientes"
      />

      {erro && (
        <Alert variant="destructive">
          <AlertDescription>
            <strong>Erro: </strong>
            {erro}
          </AlertDescription>
        </Alert>
      )}

      {sucesso && (
        <Alert variant="success">
          <AlertDescription>
            Paciente cadastrado com sucesso!
          </AlertDescription>
        </Alert>
      )}

      <Card className="max-w-3xl">
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Dados pessoais
            </h3>

            <Campo label="Nome completo *" htmlFor="nome">
              <Input
                id="nome"
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Maria Oliveira"
                maxLength={200}
                disabled={loading}
                required
              />
            </Campo>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Campo label="CPF *" htmlFor="cpf">
                <Input
                  id="cpf"
                  type="text"
                  inputMode="numeric"
                  value={cpf}
                  onChange={(e) => setCpf(e.target.value)}
                  placeholder="Somente números"
                  maxLength={14}
                  disabled={loading}
                  required
                />
              </Campo>

              <Campo label="Data de nascimento *" htmlFor="dataNascimento">
                <Input
                  id="dataNascimento"
                  type="date"
                  value={dataNascimento}
                  onChange={(e) => setDataNascimento(e.target.value)}
                  disabled={loading}
                  required
                />
              </Campo>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Campo label="Sexo *" htmlFor="sexo">
                <Select
                  id="sexo"
                  value={sexo}
                  onChange={(e) => setSexo(e.target.value)}
                  disabled={loading}
                  required
                >
                  <option value="">Selecione o sexo</option>
                  <option value="F">Feminino</option>
                  <option value="M">Masculino</option>
                  <option value="OUTRO">Outro</option>
                </Select>
              </Campo>

              <Campo label="Escolaridade" htmlFor="escolaridade">
                <Input
                  id="escolaridade"
                  type="text"
                  value={escolaridade}
                  onChange={(e) => setEscolaridade(e.target.value)}
                  placeholder="Ex.: Ensino médio completo"
                  maxLength={80}
                  disabled={loading}
                />
              </Campo>
            </div>

            <Separator />

            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Contato e endereço
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Campo label="Telefone" htmlFor="telefone">
                <Input
                  id="telefone"
                  type="tel"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  placeholder="(00) 00000-0000"
                  maxLength={20}
                  disabled={loading}
                />
              </Campo>

              <Campo label="E-mail" htmlFor="email">
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="paciente@email.com"
                  maxLength={150}
                  disabled={loading}
                />
              </Campo>
            </div>

            <Campo label="Endereço" htmlFor="endereco">
              <Input
                id="endereco"
                type="text"
                value={endereco}
                onChange={(e) => setEndereco(e.target.value)}
                placeholder="Rua, número, bairro"
                disabled={loading}
              />
            </Campo>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="sm:col-span-3">
                <Campo label="Município" htmlFor="municipio">
                  <Input
                    id="municipio"
                    type="text"
                    value={municipio}
                    onChange={(e) => setMunicipio(e.target.value)}
                    maxLength={100}
                    disabled={loading}
                  />
                </Campo>
              </div>

              <Campo label="UF" htmlFor="uf">
                <Input
                  id="uf"
                  type="text"
                  value={uf}
                  onChange={(e) => setUf(e.target.value.toUpperCase())}
                  placeholder="UF"
                  maxLength={2}
                  disabled={loading}
                />
              </Campo>
            </div>

            <Separator />

            <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Responsável
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Campo label="Nome do responsável" htmlFor="nomeResponsavel">
                <Input
                  id="nomeResponsavel"
                  type="text"
                  value={nomeResponsavel}
                  onChange={(e) => setNomeResponsavel(e.target.value)}
                  maxLength={200}
                  disabled={loading}
                />
              </Campo>

              <Campo label="Telefone do responsável" htmlFor="telResponsavel">
                <Input
                  id="telResponsavel"
                  type="tel"
                  value={telResponsavel}
                  onChange={(e) => setTelResponsavel(e.target.value)}
                  maxLength={20}
                  disabled={loading}
                />
              </Campo>
            </div>

            <Campo label="Observações" htmlFor="observacoes">
              <Textarea
                id="observacoes"
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                rows={4}
                disabled={loading}
              />
            </Campo>

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <Button
                asChild
                variant="secondary"
                disabled={loading}
              >
                <Link href="/pacientes">Cancelar</Link>
              </Button>

              <Button type="submit" disabled={loading}>
                {loading ? "Cadastrando..." : "Cadastrar Paciente"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </AppShell>
  );
}
