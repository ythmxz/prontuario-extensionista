"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { API_URL } from "../../common";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Participante = {
  id: number;
  pessoaId: number;
  pessoa?: {
    id: number;
    nome: string;
  };
};

type Acao = {
  id: number;
  titulo: string;
  status: string;
};

export default function NovaParticipacaoPage() {
  const router = useRouter();

  const [participantes, setParticipantes] = useState<Participante[]>([]);
  const [acoes, setAcoes] = useState<Acao[]>([]);
  const [participanteId, setParticipanteId] = useState("");
  const [acaoId, setAcaoId] = useState("");
  const [dataParticipacao, setDataParticipacao] = useState("");
  const [frequencia, setFrequencia] = useState("");
  const [observacoes, setObservacoes] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarDados() {
      try {
        setCarregando(true);
        setErro("");

        const [participantesResponse, acoesResponse] = await Promise.all([
          fetch(`${API_URL}/participantes`),
          fetch(`${API_URL}/acoes-extensionistas`),
        ]);

        if (!participantesResponse.ok || !acoesResponse.ok) {
          throw new Error(
            "Não foi possível carregar os participantes e as ações."
          );
        }

        const [participantesData, acoesData] = await Promise.all([
          participantesResponse.json(),
          acoesResponse.json(),
        ]);

        setParticipantes(participantesData);
        setAcoes(acoesData);

        if (participantesData.length > 0) {
          setParticipanteId(String(participantesData[0].id));
        }

        if (acoesData.length > 0) {
          setAcaoId(String(acoesData[0].id));
        }
      } catch (error) {
        setErro(
          error instanceof Error
            ? error.message
            : "Erro ao carregar os dados."
        );
      } finally {
        setCarregando(false);
      }
    }

    carregarDados();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");

    if (!participanteId) {
      setErro("Selecione um participante.");
      return;
    }
    if (!acaoId) {
      setErro("Selecione uma ação extensionista.");
      return;
    }
    if (!dataParticipacao) {
      setErro("Informe a data da participação.");
      return;
    }
    if (!frequencia.trim()) {
      setErro("Informe a frequência.");
      return;
    }

    try {
      setSalvando(true);

      const response = await fetch(`${API_URL}/participacoes-acao`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participanteId: Number(participanteId),
          acaoId: Number(acaoId),
          dataParticipacao: `${dataParticipacao}T00:00:00`,
          frequencia: frequencia.trim(),
          observacoes: observacoes.trim() || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data?.message || "Não foi possível cadastrar a participação."
        );
      }

      router.push("/participacoes");
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao cadastrar a participação."
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Nova Participação"
        description="Registre a participação de um participante em uma ação extensionista."
        backHref="/participacoes"
        backLabel="Voltar para participações"
      />

      {erro && (
        <Alert variant="destructive">
          <AlertDescription>{erro}</AlertDescription>
        </Alert>
      )}

      {carregando ? (
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">Carregando dados...</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="max-w-3xl">
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="participanteId">Participante *</Label>
                <Select
                  id="participanteId"
                  value={participanteId}
                  onChange={(event) => setParticipanteId(event.target.value)}
                  required
                >
                  <option value="">Selecione um participante</option>
                  {participantes.map((participante) => (
                    <option key={participante.id} value={participante.id}>
                      {participante.pessoa?.nome ||
                        `Participante #${participante.id}`}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="acaoId">Ação extensionista *</Label>
                <Select
                  id="acaoId"
                  value={acaoId}
                  onChange={(event) => setAcaoId(event.target.value)}
                  required
                >
                  <option value="">Selecione uma ação</option>
                  {acoes.map((acao) => (
                    <option key={acao.id} value={acao.id}>
                      {acao.titulo} — {acao.status}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="dataParticipacao">
                    Data da participação *
                  </Label>
                  <Input
                    id="dataParticipacao"
                    type="date"
                    value={dataParticipacao}
                    onChange={(event) =>
                      setDataParticipacao(event.target.value)
                    }
                    required
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="frequencia">Frequência *</Label>
                  <Select
                    id="frequencia"
                    value={frequencia}
                    onChange={(event) => setFrequencia(event.target.value)}
                    required
                  >
                    <option value="">Selecione a frequência</option>
                    <option value="PRESENTE">Presente</option>
                    <option value="AUSENTE">Ausente</option>
                    <option value="JUSTIFICADO">Justificado</option>
                  </Select>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="observacoes">Observações</Label>
                <Textarea
                  id="observacoes"
                  value={observacoes}
                  onChange={(event) => setObservacoes(event.target.value)}
                  rows={4}
                  placeholder="Observações sobre a participação..."
                />
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <Button asChild variant="secondary">
                  <Link href="/participacoes">Cancelar</Link>
                </Button>
                <Button type="submit" disabled={salvando}>
                  {salvando ? "Salvando..." : "Cadastrar participação"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </AppShell>
  );
}
