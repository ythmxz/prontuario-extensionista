"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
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
import { Textarea } from "@/components/ui/textarea";

type PacienteOpcao = {
  id: number;
  pessoa: { nome: string; cpf: string };
};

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

async function buscarLista<T>(caminho: string): Promise<T[]> {
  const response = await fetch(`${API_URL}${caminho}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Erro ao carregar dados (${caminho}): ${response.status}`);
  }
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

export default function NovoProntuarioPage() {
  const router = useRouter();

  const [pacientes, setPacientes] = useState<PacienteOpcao[]>([]);

  const [participanteId, setParticipanteId] = useState("");
  const [numeroProntuario, setNumeroProntuario] = useState("");
  const [dataAbertura, setDataAbertura] = useState("");
  const [tipoSanguineo, setTipoSanguineo] = useState("");
  const [alergias, setAlergias] = useState("");
  const [obsGerais, setObsGerais] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  useEffect(() => {
    async function carregarOpcoes() {
      try {
        const [participantes, prontuarios] = await Promise.all([
          buscarLista<PacienteOpcao>("/participantes"),
          buscarLista<{ participanteId: number }>("/prontuarios"),
        ]);

        const comProntuario = new Set(prontuarios.map((p) => p.participanteId));
        setPacientes(participantes.filter((p) => !comProntuario.has(p.id)));
      } catch (error) {
        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os dados do formulário."
        );
      } finally {
        setCarregando(false);
      }
    }

    carregarOpcoes();
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setErro(null);
    setSucesso(false);

    try {
      if (!participanteId) throw new Error("Selecione o paciente.");

      const response = await fetch(`${API_URL}/prontuarios`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participanteId: Number(participanteId),
          numeroProntuario,
          dataAbertura: dataAbertura || undefined,
          tipoSanguineo,
          alergias,
          obsGerais,
        }),
      });

      if (!response.ok) {
        let mensagem = "Não foi possível cadastrar o prontuário.";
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
        router.push("/prontuarios");
        router.refresh();
      }, 500);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro desconhecido ao cadastrar o prontuário."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Novo Prontuário"
        description="Preencha os dados abaixo para abrir um novo prontuário."
        backHref="/prontuarios"
        backLabel="Voltar para prontuários"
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
            Prontuário cadastrado com sucesso! Redirecionando...
          </AlertDescription>
        </Alert>
      )}

      <Card className="max-w-3xl">
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Campo label="Paciente *" htmlFor="paciente">
              <Select
                id="paciente"
                value={participanteId}
                onChange={(e) => setParticipanteId(e.target.value)}
                disabled={carregando}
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
                  <option key={paciente.id} value={paciente.id}>
                    {paciente.pessoa.nome} — {paciente.pessoa.cpf}
                  </option>
                ))}
              </Select>
            </Campo>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Campo label="Número do prontuário" htmlFor="numeroProntuario">
                <Input
                  id="numeroProntuario"
                  type="text"
                  value={numeroProntuario}
                  onChange={(e) => setNumeroProntuario(e.target.value)}
                  placeholder="Gerado automaticamente se vazio"
                  maxLength={30}
                />
              </Campo>

              <Campo label="Data de abertura" htmlFor="dataAbertura">
                <Input
                  id="dataAbertura"
                  type="date"
                  value={dataAbertura}
                  onChange={(e) => setDataAbertura(e.target.value)}
                />
              </Campo>
            </div>

            <Campo label="Tipo sanguíneo" htmlFor="tipoSanguineo">
              <Select
                id="tipoSanguineo"
                value={tipoSanguineo}
                onChange={(e) => setTipoSanguineo(e.target.value)}
              >
                <option value="">Não informado</option>
                {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(
                  (tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  )
                )}
              </Select>
            </Campo>

            <Campo label="Alergias" htmlFor="alergias">
              <Textarea
                id="alergias"
                value={alergias}
                onChange={(e) => setAlergias(e.target.value)}
                rows={3}
              />
            </Campo>

            <Campo label="Observações gerais" htmlFor="obsGerais">
              <Textarea
                id="obsGerais"
                value={obsGerais}
                onChange={(e) => setObsGerais(e.target.value)}
                rows={4}
              />
            </Campo>

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <Button asChild variant="secondary">
                <Link href="/prontuarios">Cancelar</Link>
              </Button>

              <Button type="submit" disabled={loading || carregando}>
                {loading ? "Cadastrando..." : "Cadastrar Prontuário"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </AppShell>
  );
}
