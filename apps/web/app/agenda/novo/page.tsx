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

type AcaoOpcao = {
  id: number;
  titulo: string;
};

type ProfissionalOpcao = {
  id: number;
  nome: string;
  tipo?: string;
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

function dataHoraLocal() {
  const agora = new Date();
  agora.setMinutes(agora.getMinutes() - agora.getTimezoneOffset());
  return agora.toISOString().slice(0, 16);
}

async function buscarLista<T>(caminho: string): Promise<T[]> {
  const response = await fetch(`${API_URL}${caminho}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Erro ao carregar dados (${caminho}): ${response.status}`);
  }
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}

export default function NovoAtendimentoPage() {
  const router = useRouter();

  const [pacientes, setPacientes] = useState<PacienteOpcao[]>([]);
  const [acoes, setAcoes] = useState<AcaoOpcao[]>([]);
  const [profissionais, setProfissionais] = useState<ProfissionalOpcao[]>([]);

  const [participanteId, setParticipanteId] = useState("");
  const [acaoId, setAcaoId] = useState("");
  const [profissionalId, setProfissionalId] = useState("");
  const [tipoAtendimento, setTipoAtendimento] = useState("");
  const [dataAtendimento, setDataAtendimento] = useState(dataHoraLocal);
  const [retornoPrevisto, setRetornoPrevisto] = useState("");
  const [motivoConsulta, setMotivoConsulta] = useState("");
  const [hipoteseDiagnostica, setHipoteseDiagnostica] = useState("");
  const [conduta, setConduta] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  useEffect(() => {
    async function carregarOpcoes() {
      try {
        const [listaPacientes, listaAcoes, listaProfissionais] =
          await Promise.all([
            buscarLista<PacienteOpcao>("/participantes"),
            buscarLista<AcaoOpcao>("/acoes-extensionistas"),
            buscarLista<ProfissionalOpcao>("/atendimentos/profissionais"),
          ]);

        setPacientes(listaPacientes);
        setAcoes(listaAcoes);
        setProfissionais(listaProfissionais);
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
      if (!acaoId) throw new Error("Selecione a ação.");
      if (!profissionalId) throw new Error("Selecione o profissional.");
      if (!tipoAtendimento) throw new Error("Selecione o tipo de atendimento.");
      if (!dataAtendimento) {
        throw new Error("Informe a data e hora do atendimento.");
      }
      if (!motivoConsulta.trim()) {
        throw new Error("Informe o motivo da consulta.");
      }

      const response = await fetch(`${API_URL}/atendimentos`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participanteId: Number(participanteId),
          acaoId: Number(acaoId),
          profissionalId: Number(profissionalId),
          tipoAtendimento,
          dataAtendimento: new Date(dataAtendimento).toISOString(),
          retornoPrevisto: retornoPrevisto || undefined,
          motivoConsulta: motivoConsulta.trim(),
          hipoteseDiagnostica,
          conduta,
        }),
      });

      if (!response.ok) {
        let mensagem = "Não foi possível cadastrar o atendimento.";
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
        router.push("/agenda");
        router.refresh();
      }, 500);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro desconhecido ao cadastrar o atendimento."
      );
    } finally {
      setLoading(false);
    }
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
          <AlertDescription>
            <strong>Erro: </strong>
            {erro}
          </AlertDescription>
        </Alert>
      )}

      {sucesso && (
        <Alert variant="success">
          <AlertDescription>
            Atendimento cadastrado com sucesso! Redirecionando...
          </AlertDescription>
        </Alert>
      )}

      <Card className="max-w-3xl">
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Campo label="Paciente *" htmlFor="paciente">
                <Select
                  id="paciente"
                  value={participanteId}
                  onChange={(e) => setParticipanteId(e.target.value)}
                  disabled={carregando}
                  required
                >
                  <option value="">
                    {carregando ? "Carregando..." : "Selecione o paciente"}
                  </option>
                  {pacientes.map((paciente) => (
                    <option key={paciente.id} value={paciente.id}>
                      {paciente.pessoa.nome} — {paciente.pessoa.cpf}
                    </option>
                  ))}
                </Select>
              </Campo>

              <Campo label="Ação *" htmlFor="acao">
                <Select
                  id="acao"
                  value={acaoId}
                  onChange={(e) => setAcaoId(e.target.value)}
                  disabled={carregando}
                  required
                >
                  <option value="">
                    {carregando ? "Carregando..." : "Selecione a ação"}
                  </option>
                  {acoes.map((acao) => (
                    <option key={acao.id} value={acao.id}>
                      {acao.titulo}
                    </option>
                  ))}
                </Select>
              </Campo>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Campo label="Profissional *" htmlFor="profissional">
                <Select
                  id="profissional"
                  value={profissionalId}
                  onChange={(e) => setProfissionalId(e.target.value)}
                  disabled={carregando}
                  required
                >
                  <option value="">
                    {carregando ? "Carregando..." : "Selecione o profissional"}
                  </option>
                  {profissionais.map((profissional) => (
                    <option key={profissional.id} value={profissional.id}>
                      {profissional.nome}
                    </option>
                  ))}
                </Select>
              </Campo>

              <Campo label="Tipo de atendimento *" htmlFor="tipoAtendimento">
                <Select
                  id="tipoAtendimento"
                  value={tipoAtendimento}
                  onChange={(e) => setTipoAtendimento(e.target.value)}
                  required
                >
                  <option value="">Selecione o tipo</option>
                  <option value="CONSULTA">Consulta</option>
                  <option value="TRIAGEM">Triagem</option>
                  <option value="ORIENTACAO">Orientação</option>
                  <option value="ACOMPANHAMENTO">Acompanhamento</option>
                  <option value="OUTRO">Outro</option>
                </Select>
              </Campo>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Campo label="Data e hora *" htmlFor="dataAtendimento">
                <Input
                  id="dataAtendimento"
                  type="datetime-local"
                  value={dataAtendimento}
                  onChange={(e) => setDataAtendimento(e.target.value)}
                  required
                />
              </Campo>

              <Campo label="Retorno previsto" htmlFor="retornoPrevisto">
                <Input
                  id="retornoPrevisto"
                  type="date"
                  value={retornoPrevisto}
                  onChange={(e) => setRetornoPrevisto(e.target.value)}
                />
              </Campo>
            </div>

            <Campo label="Motivo da consulta *" htmlFor="motivoConsulta">
              <Textarea
                id="motivoConsulta"
                value={motivoConsulta}
                onChange={(e) => setMotivoConsulta(e.target.value)}
                rows={3}
                required
              />
            </Campo>

            <Campo label="Hipótese diagnóstica" htmlFor="hipoteseDiagnostica">
              <Textarea
                id="hipoteseDiagnostica"
                value={hipoteseDiagnostica}
                onChange={(e) => setHipoteseDiagnostica(e.target.value)}
                rows={3}
              />
            </Campo>

            <Campo label="Conduta" htmlFor="conduta">
              <Textarea
                id="conduta"
                value={conduta}
                onChange={(e) => setConduta(e.target.value)}
                rows={3}
              />
            </Campo>

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <Button asChild variant="secondary">
                <Link href="/agenda">Cancelar</Link>
              </Button>

              <Button type="submit" disabled={loading || carregando}>
                {loading ? "Cadastrando..." : "Cadastrar Atendimento"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </AppShell>
  );
}
