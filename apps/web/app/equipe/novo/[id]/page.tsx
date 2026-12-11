"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

import {
  API_URL,
  fetchWithAuth,
  getWithAuth,
  useCurrentUser,
} from "@/app/common";

import { AppShell, PageHeader } from "@/components/AppShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

type MembroEquipe = {
  id: number;
  pessoaId: number;
  departamentoId: number;
  tipo: string;
  matricula: string | null;
  vinculo: string | null;
};

type PessoaOpcao = {
  id: number;
  nome: string;
  cpf?: string;
};

type DepartamentoOpcao = {
  id: number;
  nome: string;
  sigla?: string | null;
};

function extrairMensagemErro(
  resposta: unknown,
  fallback: string
): string {
  if (
    resposta &&
    typeof resposta === "object" &&
    "message" in resposta &&
    typeof resposta.message === "string"
  ) {
    return resposta.message;
  }

  return fallback;
}

export default function EditarMembroEquipePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const membroId = params?.id;

  const { isGerente, loading: loadingUser } = useCurrentUser();

  const [pessoaId, setPessoaId] = useState("");
  const [departamentoId, setDepartamentoId] = useState("");
  const [tipo, setTipo] = useState("");
  const [matricula, setMatricula] = useState("");
  const [vinculo, setVinculo] = useState("");

  const [pessoas, setPessoas] = useState<PessoaOpcao[]>([]);
  const [departamentos, setDepartamentos] = useState<DepartamentoOpcao[]>(
    []
  );

  const [carregandoDados, setCarregandoDados] = useState(true);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  useEffect(() => {
    if (loadingUser) return;

    if (!isGerente) {
      setCarregandoDados(false);
      return;
    }

    if (!membroId || !/^\d+$/.test(membroId)) {
      setErro("Identificador do membro inválido.");
      setCarregandoDados(false);
      return;
    }

    let cancelado = false;

    async function carregarDados() {
      try {
        setErro(null);

        const [membroResponse, pessoasResponse, departamentosResponse] =
          await Promise.all([
            getWithAuth(`${API_URL}/membros-equipe/${membroId}`, {
              cache: "no-store",
            }),
            getWithAuth(`${API_URL}/pessoas`, {
              cache: "no-store",
            }),
            getWithAuth(`${API_URL}/departments`, {
              cache: "no-store",
            }),
          ]);

        if (!membroResponse.ok) {
          throw new Error(
            membroResponse.status === 404
              ? "Membro da equipe não encontrado."
              : `Erro ao carregar membro (${membroResponse.status}).`
          );
        }

        if (!pessoasResponse.ok) {
          throw new Error(
            `Erro ao carregar pessoas (${pessoasResponse.status}).`
          );
        }

        if (!departamentosResponse.ok) {
          throw new Error(
            `Erro ao carregar departamentos (${departamentosResponse.status}).`
          );
        }

        const membro =
          (await membroResponse.json()) as MembroEquipe;
        const listaPessoas =
          (await pessoasResponse.json()) as PessoaOpcao[];
        const listaDepartamentos =
          (await departamentosResponse.json()) as DepartamentoOpcao[];

        if (cancelado) return;

        setPessoaId(String(membro.pessoaId ?? ""));
        setDepartamentoId(String(membro.departamentoId ?? ""));
        setTipo(membro.tipo ?? "");
        setMatricula(membro.matricula ?? "");
        setVinculo(membro.vinculo ?? "");

        setPessoas(Array.isArray(listaPessoas) ? listaPessoas : []);
        setDepartamentos(
          Array.isArray(listaDepartamentos) ? listaDepartamentos : []
        );
      } catch (error) {
        if (cancelado) return;

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os dados do membro."
        );
      } finally {
        if (!cancelado) {
          setCarregandoDados(false);
        }
      }
    }

    carregarDados();

    return () => {
      cancelado = true;
    };
  }, [membroId, isGerente, loadingUser]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setSaving(true);
    setErro(null);
    setSucesso(false);

    try {
      if (!isGerente) {
        throw new Error(
          "Apenas gerentes podem editar membros da equipe."
        );
      }

      if (!pessoaId) {
        throw new Error("Selecione a pessoa.");
      }

      if (!departamentoId) {
        throw new Error("Selecione o departamento.");
      }

      if (!tipo.trim()) {
        throw new Error("Informe o tipo do membro.");
      }

      if (!matricula.trim()) {
        throw new Error("Informe a matrícula.");
      }

      if (!vinculo.trim()) {
        throw new Error("Informe o vínculo.");
      }

      const pessoaIdNumero = Number(pessoaId);
      const departamentoIdNumero = Number(departamentoId);

      if (
        !Number.isInteger(pessoaIdNumero) ||
        pessoaIdNumero <= 0 ||
        !Number.isInteger(departamentoIdNumero) ||
        departamentoIdNumero <= 0
      ) {
        throw new Error("Pessoa ou departamento inválido.");
      }

      const response = await fetchWithAuth(
        `${API_URL}/membros-equipe/${membroId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pessoaId: pessoaIdNumero,
            departamentoId: departamentoIdNumero,
            tipo: tipo.trim(),
            matricula: matricula.trim(),
            vinculo: vinculo.trim(),
          }),
        }
      );

      const contentType = response.headers.get("content-type");
      let resposta: unknown = null;

      if (contentType?.includes("application/json")) {
        resposta = await response.json();
      } else {
        resposta = await response.text();
      }

      if (!response.ok) {
        throw new Error(
          extrairMensagemErro(
            resposta,
            "Não foi possível atualizar o membro da equipe."
          )
        );
      }

      setSucesso(true);

      setTimeout(() => {
        router.push("/equipe");
        router.refresh();
      }, 500);
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro desconhecido ao atualizar o membro."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Editar Membro da Equipe"
        description="Atualize as informações do membro da equipe."
        backHref="/equipe"
        backLabel="Voltar para equipe"
      />

      {!loadingUser && !isGerente && (
        <Alert variant="destructive">
          <AlertDescription>
            Apenas gerentes podem editar membros da equipe.
          </AlertDescription>
        </Alert>
      )}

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
            Membro da equipe atualizado com sucesso! Redirecionando...
          </AlertDescription>
        </Alert>
      )}

      <Card className="max-w-3xl">
        <CardContent>
          {loadingUser || carregandoDados ? (
            <p className="text-sm text-muted-foreground">
              Carregando dados do membro...
            </p>
          ) : isGerente && !erro ? (
            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-4"
            >
              <div className="flex flex-col gap-2">
                <Label htmlFor="pessoaId">Pessoa *</Label>
                <Select
                  id="pessoaId"
                  value={pessoaId}
                  onChange={(e) => setPessoaId(e.target.value)}
                  required
                >
                  <option value="">Selecione uma pessoa</option>
                  {pessoas.map((pessoa) => (
                    <option key={pessoa.id} value={pessoa.id}>
                      {pessoa.nome}
                      {pessoa.cpf ? ` — ${pessoa.cpf}` : ""}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="departamentoId">
                  Departamento *
                </Label>
                <Select
                  id="departamentoId"
                  value={departamentoId}
                  onChange={(e) =>
                    setDepartamentoId(e.target.value)
                  }
                  required
                >
                  <option value="">Selecione um departamento</option>
                  {departamentos.map((departamento) => (
                    <option
                      key={departamento.id}
                      value={departamento.id}
                    >
                      {departamento.nome}
                      {departamento.sigla
                        ? ` (${departamento.sigla})`
                        : ""}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="tipo">Tipo *</Label>
                <Input
                  id="tipo"
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="matricula">Matrícula *</Label>
                <Input
                  id="matricula"
                  value={matricula}
                  onChange={(e) => setMatricula(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="vinculo">Vínculo *</Label>
                <Input
                  id="vinculo"
                  value={vinculo}
                  onChange={(e) => setVinculo(e.target.value)}
                  required
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? "Salvando..." : "Salvar Alterações"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  asChild
                >
                  <Link href="/equipe">Cancelar</Link>
                </Button>
              </div>
            </form>
          ) : null}
        </CardContent>
      </Card>
    </AppShell>
  );
}