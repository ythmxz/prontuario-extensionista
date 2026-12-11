"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { API_URL, fetchWithAuth } from "../../common";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

type Usuario = {
  id: string;
  email: string;
  tipo: string;
};

type Acao = {
  id: number;
  titulo: string;
  status: string;
};

type TipoRelacionamento = "coordenador" | "autor" | "membro";

const ENDPOINT_POR_RELACIONAMENTO: Record<TipoRelacionamento, string> = {
  coordenador: "/coordenadores-acao",
  autor: "/autores-acao",
  membro: "/membros-acao",
};

export default function NovoMembroPage() {
  const router = useRouter();

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [acoes, setAcoes] = useState<Acao[]>([]);

  const [userId, setUserId] = useState("");
  const [acaoId, setAcaoId] = useState("");
  const [relacionamento, setRelacionamento] =
    useState<TipoRelacionamento>("membro");

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarDados() {
      try {
        setCarregando(true);
        setErro("");

        const [usuariosResponse, acoesResponse] = await Promise.all([
          fetchWithAuth(`${API_URL}/users`, { cache: "no-store" }),
          fetchWithAuth(`${API_URL}/acoes-extensionistas`, { cache: "no-store" }),
        ]);

        if (!usuariosResponse.ok || !acoesResponse.ok) {
          throw new Error("Não foi possível carregar os dados necessários.");
        }

        const [usuariosData, acoesData] = await Promise.all([
          usuariosResponse.json(),
          acoesResponse.json(),
        ]);

        setUsuarios(Array.isArray(usuariosData) ? usuariosData : []);
        setAcoes(Array.isArray(acoesData) ? acoesData : []);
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

    if (!userId) {
      setErro("Selecione um usuário.");
      return;
    }

    if (!acaoId) {
      setErro("Selecione uma ação extensionista.");
      return;
    }

    try {
      setSalvando(true);

      const endpoint = ENDPOINT_POR_RELACIONAMENTO[relacionamento];
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          acaoId: Number(acaoId),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.message || "Não foi possível cadastrar o vínculo."
        );
      }

      router.push("/membros");
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro ao cadastrar o vínculo."
      );
    } finally {
      setSalvando(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Novo Vínculo na Ação"
        description="Vincule um usuário como coordenador, autor ou membro de uma ação extensionista."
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
                <Label htmlFor="userId">Usuário *</Label>
                <Select
                  id="userId"
                  value={userId}
                  onChange={(event) => setUserId(event.target.value)}
                  required
                >
                  <option value="">Selecione um usuário</option>
                  {usuarios.map((usuario) => (
                    <option key={usuario.id} value={usuario.id}>
                      {usuario.email} ({usuario.tipo})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                        {acao.titulo}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="relacionamento">Papel na ação *</Label>
                  <Select
                    id="relacionamento"
                    value={relacionamento}
                    onChange={(event) =>
                      setRelacionamento(
                        event.target.value as TipoRelacionamento
                      )
                    }
                    required
                  >
                    <option value="coordenador">Coordenador da ação</option>
                    <option value="autor">Autor da ação</option>
                    <option value="membro">Membro da ação</option>
                  </Select>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <Button asChild variant="secondary">
                  <Link href="/membros">Cancelar</Link>
                </Button>
                <Button type="submit" disabled={salvando}>
                  {salvando ? "Salvando..." : "Salvar vínculo"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </AppShell>
  );
}
