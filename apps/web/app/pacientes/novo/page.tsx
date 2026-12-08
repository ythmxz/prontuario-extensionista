"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { API_URL } from "../../common";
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

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setErro(null);
    setSucesso(false);

    try {
      if (!nome.trim()) throw new Error("Informe o nome do paciente.");
      if (cpf.replace(/\D/g, "").length !== 11) {
        throw new Error("Informe um CPF com 11 dígitos.");
      }
      if (!dataNascimento) throw new Error("Informe a data de nascimento.");
      if (!sexo) throw new Error("Selecione o sexo.");
      if (uf.trim() && uf.trim().length !== 2) {
        throw new Error("A UF deve ter 2 letras.");
      }

      const response = await fetch(`${API_URL}/participantes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: nome.trim(),
          cpf: cpf.replace(/\D/g, ""),
          dataNascimento,
          sexo,
          telefone,
          email,
          endereco,
          municipio,
          uf,
          escolaridade,
          nomeResponsavel,
          telResponsavel,
          observacoes,
        }),
      });

      if (!response.ok) {
        let mensagem = "Não foi possível cadastrar o paciente.";
        try {
          const resposta = (await response.json()) as { message?: string };
          if (resposta?.message) mensagem = resposta.message;
        } catch {
          // mantém a mensagem padrão
        }
        throw new Error(mensagem);
      }

      setSucesso(true);
      setTimeout(() => {
        router.push("/pacientes");
        router.refresh();
      }, 500);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro desconhecido ao cadastrar o paciente."
      );
    } finally {
      setLoading(false);
    }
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
            Paciente cadastrado com sucesso! Redirecionando...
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
                  required
                />
              </Campo>

              <Campo label="Data de nascimento *" htmlFor="dataNascimento">
                <Input
                  id="dataNascimento"
                  type="date"
                  value={dataNascimento}
                  onChange={(e) => setDataNascimento(e.target.value)}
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
                />
              </Campo>

              <Campo label="Telefone do responsável" htmlFor="telResponsavel">
                <Input
                  id="telResponsavel"
                  type="tel"
                  value={telResponsavel}
                  onChange={(e) => setTelResponsavel(e.target.value)}
                  maxLength={20}
                />
              </Campo>
            </div>

            <Campo label="Observações" htmlFor="observacoes">
              <Textarea
                id="observacoes"
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                rows={4}
              />
            </Campo>

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <Button asChild variant="secondary">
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
