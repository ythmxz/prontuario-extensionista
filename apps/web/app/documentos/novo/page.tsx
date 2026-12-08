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

type Acao = {
  id: number;
  titulo: string;
  status: string;
};

export default function NovoDocumentoPage() {
  const router = useRouter();

  const [acoes, setAcoes] = useState<Acao[]>([]);
  const [acaoId, setAcaoId] = useState("");
  const [tipo, setTipo] = useState("");
  const [titulo, setTitulo] = useState("");
  const [arquivoUrl, setArquivoUrl] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarAcoes() {
      try {
        setCarregando(true);
        setErro("");

        const response = await fetch(`${API_URL}/acoes-extensionistas`);
        if (!response.ok) {
          throw new Error("Não foi possível carregar as ações extensionistas.");
        }

        const data = await response.json();
        setAcoes(data);

        if (data.length > 0) {
          setAcaoId(String(data[0].id));
        }
      } catch (error) {
        setErro(
          error instanceof Error
            ? error.message
            : "Erro ao carregar as ações."
        );
      } finally {
        setCarregando(false);
      }
    }

    carregarAcoes();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro("");

    if (!acaoId) {
      setErro("Selecione uma ação extensionista.");
      return;
    }
    if (!tipo.trim()) {
      setErro("Informe o tipo do documento.");
      return;
    }
    if (!titulo.trim()) {
      setErro("Informe o título do documento.");
      return;
    }
    if (!arquivoUrl.trim()) {
      setErro("Informe a URL do arquivo.");
      return;
    }

    try {
      setSalvando(true);

      const response = await fetch(`${API_URL}/documentos-acao`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          acaoId: Number(acaoId),
          tipo: tipo.trim(),
          titulo: titulo.trim(),
          arquivoUrl: arquivoUrl.trim(),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data?.message || "Não foi possível cadastrar o documento."
        );
      }

      router.push("/documentos");
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao cadastrar o documento."
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Novo Documento"
        description="Cadastre um documento relacionado a uma ação extensionista."
        backHref="/documentos"
        backLabel="Voltar para documentos"
      />

      {erro && (
        <Alert variant="destructive">
          <AlertDescription>{erro}</AlertDescription>
        </Alert>
      )}

      {carregando ? (
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">Carregando ações...</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="max-w-3xl">
          <CardContent>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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

              <div className="flex flex-col gap-2">
                <Label htmlFor="tipo">Tipo do documento *</Label>
                <Select
                  id="tipo"
                  value={tipo}
                  onChange={(event) => setTipo(event.target.value)}
                  required
                >
                  <option value="">Selecione o tipo</option>
                  <option value="RELATORIO">Relatório</option>
                  <option value="MATERIAL_EDUCATIVO">Material educativo</option>
                  <option value="FOTO">Foto</option>
                  <option value="VIDEO">Vídeo</option>
                  <option value="OUTRO">Outro</option>
                </Select>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="titulo">Título *</Label>
                <Input
                  id="titulo"
                  type="text"
                  value={titulo}
                  onChange={(event) => setTitulo(event.target.value)}
                  placeholder="Título do documento"
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="arquivoUrl">URL do arquivo *</Label>
                <Input
                  id="arquivoUrl"
                  type="url"
                  value={arquivoUrl}
                  onChange={(event) => setArquivoUrl(event.target.value)}
                  placeholder="https://..."
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Informe o endereço onde o arquivo está disponível.
                </p>
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <Button asChild variant="secondary">
                  <Link href="/documentos">Cancelar</Link>
                </Button>
                <Button type="submit" disabled={salvando}>
                  {salvando ? "Salvando..." : "Cadastrar documento"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </AppShell>
  );
}
