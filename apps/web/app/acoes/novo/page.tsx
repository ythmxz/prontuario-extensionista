"use client";

import { useState, type FormEvent } from "react";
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

export default function NovaAcaoPage() {
  const router = useRouter();

  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [tipoAcaoId, setTipoAcaoId] = useState("");
  const [localId, setLocalId] = useState("");
  const [linhaAtuacaoId, setLinhaAtuacaoId] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [cargaHoraria, setCargaHoraria] = useState("");
  const [modalidade, setModalidade] = useState("");
  const [publicoAlvo, setPublicoAlvo] = useState("");
  const [status, setStatus] = useState("");

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setErro(null);
    setSucesso(false);

    try {
      if (!titulo.trim()) throw new Error("Informe o título da ação.");
      if (!descricao.trim()) throw new Error("Informe a descrição da ação.");
      if (!tipoAcaoId) throw new Error("Selecione o tipo da ação.");
      if (!localId) throw new Error("Selecione o local da ação.");
      if (!linhaAtuacaoId) throw new Error("Selecione a linha de atuação.");
      if (!dataInicio) throw new Error("Informe a data de início.");
      if (!cargaHoraria) throw new Error("Informe a carga horária.");
      if (!modalidade) throw new Error("Selecione a modalidade.");
      if (!publicoAlvo.trim()) throw new Error("Informe o público-alvo.");
      if (!status) throw new Error("Selecione o status.");

      const payload: Record<string, unknown> = {
        titulo: titulo.trim(),
        descricao: descricao.trim(),
        tipoAcaoId: Number(tipoAcaoId),
        localId: Number(localId),
        linhaAtuacaoId: Number(linhaAtuacaoId),
        dataInicio: new Date(`${dataInicio}T00:00:00`).toISOString(),
        cargaHoraria: Number(cargaHoraria),
        modalidade,
        publicoAlvo: publicoAlvo.trim(),
        status,
      };

      if (dataFim) {
        payload.dataFim = new Date(`${dataFim}T00:00:00`).toISOString();
      }

      const response = await fetch(`${API_URL}/acoes-extensionistas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const contentType = response.headers.get("content-type");
      const resposta: unknown = contentType?.includes("application/json")
        ? await response.json()
        : await response.text();

      if (!response.ok) {
        let mensagem = "Não foi possível cadastrar a ação.";
        if (
          resposta &&
          typeof resposta === "object" &&
          "message" in resposta &&
          typeof (resposta as { message: unknown }).message === "string"
        ) {
          mensagem = (resposta as { message: string }).message;
        }
        throw new Error(mensagem);
      }

      setSucesso(true);
      setTimeout(() => {
        router.push("/acoes");
        router.refresh();
      }, 500);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro desconhecido ao cadastrar a ação."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Cadastrar Nova Ação Extensionista"
        description="Preencha os dados abaixo para cadastrar uma nova ação extensionista."
        backHref="/acoes"
        backLabel="Voltar para ações"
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
            Ação cadastrada com sucesso! Redirecionando...
          </AlertDescription>
        </Alert>
      )}

      <Card className="max-w-3xl">
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="titulo">Título *</Label>
              <Input
                id="titulo"
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex.: Programa de Reforço Escolar Comunitário"
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="descricao">Descrição *</Label>
              <Textarea
                id="descricao"
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Descreva a ação extensionista"
                rows={4}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="tipoAcao">Tipo de Ação *</Label>
                <Select
                  id="tipoAcao"
                  value={tipoAcaoId}
                  onChange={(e) => setTipoAcaoId(e.target.value)}
                  required
                >
                  <option value="">Selecione o tipo</option>
                  <option value="1">Projeto</option>
                  <option value="2">Curso</option>
                </Select>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="local">Local *</Label>
                <Select
                  id="local"
                  value={localId}
                  onChange={(e) => setLocalId(e.target.value)}
                  required
                >
                  <option value="">Selecione o local</option>
                  <option value="1">Campus Principal</option>
                  <option value="2">Escola Municipal Comunitária</option>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="linhaAtuacao">Linha de Atuação *</Label>
              <Select
                id="linhaAtuacao"
                value={linhaAtuacaoId}
                onChange={(e) => setLinhaAtuacaoId(e.target.value)}
                required
              >
                <option value="">Selecione a linha de atuação</option>
                <option value="1">Educação e Extensão Comunitária</option>
              </Select>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="dataInicio">Data de Início *</Label>
                <Input
                  id="dataInicio"
                  type="date"
                  value={dataInicio}
                  onChange={(e) => setDataInicio(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="dataFim">Data de Término</Label>
                <Input
                  id="dataFim"
                  type="date"
                  value={dataFim}
                  onChange={(e) => setDataFim(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="cargaHoraria">Carga Horária *</Label>
              <Input
                id="cargaHoraria"
                type="number"
                min="0"
                step="0.5"
                value={cargaHoraria}
                onChange={(e) => setCargaHoraria(e.target.value)}
                placeholder="Ex.: 40.5"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="modalidade">Modalidade *</Label>
                <Select
                  id="modalidade"
                  value={modalidade}
                  onChange={(e) => setModalidade(e.target.value)}
                  required
                >
                  <option value="">Selecione a modalidade</option>
                  <option value="PRESENCIAL">Presencial</option>
                  <option value="REMOTO">Remoto</option>
                  <option value="HIBRIDO">Híbrido</option>
                </Select>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="status">Status *</Label>
                <Select
                  id="status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  required
                >
                  <option value="">Selecione o status</option>
                  <option value="PLANEJADA">Planejada</option>
                  <option value="EM_ANDAMENTO">Em andamento</option>
                  <option value="CONCLUIDA">Concluída</option>
                  <option value="CANCELADA">Cancelada</option>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="publicoAlvo">Público-alvo *</Label>
              <Input
                id="publicoAlvo"
                type="text"
                value={publicoAlvo}
                onChange={(e) => setPublicoAlvo(e.target.value)}
                placeholder="Ex.: Crianças e Adolescentes"
                required
              />
            </div>

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <Button asChild variant="secondary">
                <Link href="/acoes">Cancelar</Link>
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Cadastrando..." : "Cadastrar Ação"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </AppShell>
  );
}
