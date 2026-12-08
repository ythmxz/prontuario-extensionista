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

type Pessoa = {
  id: number;
  nome: string;
  cpf?: string | null;
};

type Departamento = {
  id: number;
  nome: string;
};

export default function NovoMembroPage() {
  const router = useRouter();

  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [departamentos, setDepartamentos] = useState<Departamento[]>([]);

  const [pessoaId, setPessoaId] = useState("");
  const [departamentoId, setDepartamentoId] = useState("");
  const [tipo, setTipo] = useState("");
  const [matricula, setMatricula] = useState("");
  const [vinculo, setVinculo] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarDados() {
      try {
        setCarregando(true);
        setErro("");

        const [pessoasResponse, departamentosResponse] = await Promise.all([
          fetch(`${API_URL}/pessoas`),
          fetch(`${API_URL}/departments`),
        ]);

        if (!pessoasResponse.ok || !departamentosResponse.ok) {
          throw new Error("Não foi possível carregar os dados necessários.");
        }

        const [pessoasData, departamentosData] = await Promise.all([
          pessoasResponse.json(),
          departamentosResponse.json(),
        ]);

        setPessoas(pessoasData);
        setDepartamentos(departamentosData);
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

    if (!pessoaId) {
      setErro("Selecione uma pessoa.");
      return;
    }

    if (!tipo) {
      setErro("Selecione o tipo do membro.");
      return;
    }

    try {
      setSalvando(true);

      const response = await fetch(`${API_URL}/membros-equipe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pessoaId: Number(pessoaId),
          departamentoId: departamentoId ? Number(departamentoId) : undefined,
          tipo,
          matricula: matricula.trim() || undefined,
          vinculo: vinculo.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Não foi possível cadastrar o membro.");
      }

      router.push("/membros");
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao cadastrar o membro."
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Novo Membro"
        description="Cadastre uma pessoa como membro da equipe."
        backHref="/membros"
        backLabel="Voltar para membros"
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
                <Label htmlFor="pessoaId">Pessoa *</Label>
                <Select
                  id="pessoaId"
                  value={pessoaId}
                  onChange={(event) => setPessoaId(event.target.value)}
                  required
                >
                  <option value="">Selecione uma pessoa</option>
                  {pessoas.map((pessoa) => (
                    <option key={pessoa.id} value={pessoa.id}>
                      {pessoa.nome}
                      {pessoa.cpf ? ` — CPF: ${pessoa.cpf}` : ""}
                    </option>
                  ))}
                </Select>
                <Link
                  href="/pessoas/novo?retorno=/membros/novo"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  + Cadastrar nova pessoa
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="departamentoId">Departamento</Label>
                  <Select
                    id="departamentoId"
                    value={departamentoId}
                    onChange={(event) => setDepartamentoId(event.target.value)}
                  >
                    <option value="">Nenhum departamento</option>
                    {departamentos.map((departamento) => (
                      <option key={departamento.id} value={departamento.id}>
                        {departamento.nome}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="tipo">Tipo do membro *</Label>
                  <Select
                    id="tipo"
                    value={tipo}
                    onChange={(event) => setTipo(event.target.value)}
                    required
                  >
                    <option value="">Selecione o tipo</option>
                    <option value="COORDENADOR">Coordenador</option>
                    <option value="DOCENTE">Docente</option>
                    <option value="DISCENTE">Discente</option>
                    <option value="VOLUNTARIO">Voluntário</option>
                    <option value="TECNICO">Técnico</option>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="matricula">Matrícula</Label>
                  <Input
                    id="matricula"
                    type="text"
                    value={matricula}
                    onChange={(event) => setMatricula(event.target.value)}
                    placeholder="Matrícula"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="vinculo">Vínculo</Label>
                  <Input
                    id="vinculo"
                    type="text"
                    value={vinculo}
                    onChange={(event) => setVinculo(event.target.value)}
                    placeholder="Ex.: Bolsista, voluntário, servidor..."
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <Button asChild variant="secondary">
                  <Link href="/membros">Cancelar</Link>
                </Button>
                <Button type="submit" disabled={salvando}>
                  {salvando ? "Salvando..." : "Cadastrar membro"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </AppShell>
  );
}
