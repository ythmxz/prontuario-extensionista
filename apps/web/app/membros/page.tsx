"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { API_URL, fetchWithAuth } from "@/app/common";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

type VinculoAcao = {
  id: number;
  userId: string;
  acaoId: number;
};

type TipoRelacionamento = "coordenador" | "autor" | "membro";

const ENDPOINT_POR_RELACIONAMENTO: Record<TipoRelacionamento, string> = {
  coordenador: "/coordenadores-acao",
  autor: "/autores-acao",
  membro: "/membros-acao",
};

const LABEL_POR_RELACIONAMENTO: Record<TipoRelacionamento, string> = {
  coordenador: "Coordenador",
  autor: "Autor",
  membro: "Membro",
};

function formatarStatus(status?: string) {
  switch (status) {
    case "PLANEJADA":
      return "Planejada";
    case "EM_ANDAMENTO":
      return "Em andamento";
    case "CONCLUIDA":
      return "Concluída";
    case "CANCELADA":
      return "Cancelada";
    default:
      return status || "Não informado";
  }
}

export default function MembrosPage() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [acoes, setAcoes] = useState<Acao[]>([]);
  const [coordenadores, setCoordenadores] = useState<VinculoAcao[]>([]);
  const [autores, setAutores] = useState<VinculoAcao[]>([]);
  const [membros, setMembros] = useState<VinculoAcao[]>([]);

  const [userId, setUserId] = useState("");
  const [acaoId, setAcaoId] = useState("");
  const [relacionamento, setRelacionamento] =
    useState<TipoRelacionamento>("membro");

  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const acaoPorId = useMemo(
    () => new Map(acoes.map((acao) => [acao.id, acao])),
    [acoes]
  );

  const fetchAllData = useCallback(async () => {
    const [
      usuariosResponse,
      acoesResponse,
      coordenadoresResponse,
      autoresResponse,
      membrosResponse,
    ] = await Promise.all([
      fetchWithAuth(`${API_URL}/users`, { cache: "no-store" }),
      fetchWithAuth(`${API_URL}/acoes-extensionistas`, { cache: "no-store" }),
      fetchWithAuth(`${API_URL}/coordenadores-acao`, { cache: "no-store" }),
      fetchWithAuth(`${API_URL}/autores-acao`, { cache: "no-store" }),
      fetchWithAuth(`${API_URL}/membros-acao`, { cache: "no-store" }),
    ]);

    if (!usuariosResponse.ok) throw new Error("Erro ao carregar usuários.");
    if (!acoesResponse.ok) throw new Error("Erro ao carregar ações.");
    if (!coordenadoresResponse.ok) {
      throw new Error("Erro ao carregar coordenadores.");
    }
    if (!autoresResponse.ok) throw new Error("Erro ao carregar autores.");
    if (!membrosResponse.ok) throw new Error("Erro ao carregar membros.");

    const [
      usuariosData,
      acoesData,
      coordenadoresData,
      autoresData,
      membrosData,
    ] = await Promise.all([
      usuariosResponse.json(),
      acoesResponse.json(),
      coordenadoresResponse.json(),
      autoresResponse.json(),
      membrosResponse.json(),
    ]);

    return {
      usuarios: Array.isArray(usuariosData) ? usuariosData : [],
      acoes: Array.isArray(acoesData) ? acoesData : [],
      coordenadores: Array.isArray(coordenadoresData) ? coordenadoresData : [],
      autores: Array.isArray(autoresData) ? autoresData : [],
      membros: Array.isArray(membrosData) ? membrosData : [],
    };
  }, []);

  useEffect(() => {
    let ignore = false;

    fetchAllData()
      .then((res) => {
        if (ignore) return;
        setUsuarios(res.usuarios);
        setAcoes(res.acoes);
        setCoordenadores(res.coordenadores);
        setAutores(res.autores);
        setMembros(res.membros);
      })
      .catch((error) => {
        if (ignore) return;
        setErro(
          error instanceof Error ? error.message : "Erro ao carregar dados."
        );
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [fetchAllData]);

  const todosVinculos = useMemo(
    () => [
      ...coordenadores.map((item) => ({
        ...item,
        tipoRelacionamento: "coordenador" as const,
      })),
      ...autores.map((item) => ({
        ...item,
        tipoRelacionamento: "autor" as const,
      })),
      ...membros.map((item) => ({
        ...item,
        tipoRelacionamento: "membro" as const,
      })),
    ],
    [coordenadores, autores, membros]
  );

  const usuariosSemVinculo = usuarios.filter(
    (usuario) => !todosVinculos.some((vinculo) => vinculo.userId === usuario.id)
  );

  async function vincularUsuario(event: FormEvent) {
    event.preventDefault();
    setErro("");
    setSucesso("");

    if (!userId || !acaoId) {
      setErro("Selecione o usuário e a ação.");
      return;
    }

    const listaAlvo =
      relacionamento === "coordenador"
        ? coordenadores
        : relacionamento === "autor"
          ? autores
          : membros;

    const jaVinculado = listaAlvo.some(
      (vinculo) =>
        vinculo.userId === userId && vinculo.acaoId === Number(acaoId)
    );

    if (jaVinculado) {
      setErro(
        `Este usuário já está vinculado como ${LABEL_POR_RELACIONAMENTO[relacionamento].toLowerCase()} nesta ação.`
      );
      return;
    }

    try {
      setSalvando(true);

      const endpoint = ENDPOINT_POR_RELACIONAMENTO[relacionamento];
      const response = await fetchWithAuth(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          acaoId: Number(acaoId),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message || "Erro ao vincular usuário.");
      }

      setSucesso(
        `Usuário vinculado como ${LABEL_POR_RELACIONAMENTO[relacionamento].toLowerCase()} com sucesso.`
      );
      setUserId("");
      setAcaoId("");

      const refreshed = await fetchAllData();
      setUsuarios(refreshed.usuarios);
      setAcoes(refreshed.acoes);
      setCoordenadores(refreshed.coordenadores);
      setAutores(refreshed.autores);
      setMembros(refreshed.membros);
    } catch (error) {
      setErro(
        error instanceof Error ? error.message : "Erro ao vincular usuário."
      );
    } finally {
      setSalvando(false);
    }
  }

  async function removerVinculo(
    tipo: TipoRelacionamento,
    vinculoId: number
  ) {
    setErro("");
    setSucesso("");

    try {
      const endpoint = ENDPOINT_POR_RELACIONAMENTO[tipo];
      const response = await fetchWithAuth(`${API_URL}${endpoint}/${vinculoId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Não foi possível remover o vínculo.");
      }

      setSucesso("Vínculo removido com sucesso.");
      const refreshed = await fetchAllData();
      setUsuarios(refreshed.usuarios);
      setAcoes(refreshed.acoes);
      setCoordenadores(refreshed.coordenadores);
      setAutores(refreshed.autores);
      setMembros(refreshed.membros);
    } catch (error) {
      setErro(
        error instanceof Error ? error.message : "Erro ao remover vínculo."
      );
    }
  }

  function nomeAcao(acaoIdValue: number) {
    return acaoPorId.get(acaoIdValue)?.titulo || `Ação #${acaoIdValue}`;
  }

  return (
    <AppShell>
      <PageHeader
        title="Membros das Ações"
        description="Vincule usuários como coordenadores, autores ou membros das ações extensionistas."
        action={
          <Button asChild>
            <Link href="/membros/novo">
              <Plus className="size-4" />
              Novo vínculo
            </Link>
          </Button>
        }
      />

      {erro && (
        <Alert variant="destructive">
          <AlertDescription>{erro}</AlertDescription>
        </Alert>
      )}

      {sucesso && (
        <Alert variant="success">
          <AlertDescription>{sucesso}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">Carregando...</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Vincular usuário a uma ação</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={vincularUsuario}
                className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
              >
                <Select
                  value={userId}
                  onChange={(event) => setUserId(event.target.value)}
                  required
                >
                  <option value="">Selecione o usuário</option>
                  {usuarios.map((usuario) => (
                    <option key={usuario.id} value={usuario.id}>
                      {usuario.email} ({usuario.tipo})
                    </option>
                  ))}
                </Select>

                <Select
                  value={acaoId}
                  onChange={(event) => setAcaoId(event.target.value)}
                  required
                >
                  <option value="">Selecione a ação</option>
                  {acoes.map((acao) => (
                    <option key={acao.id} value={acao.id}>
                      {acao.titulo} — {formatarStatus(acao.status)}
                    </option>
                  ))}
                </Select>

                <Select
                  value={relacionamento}
                  onChange={(event) =>
                    setRelacionamento(event.target.value as TipoRelacionamento)
                  }
                  required
                >
                  <option value="coordenador">Coordenador da ação</option>
                  <option value="autor">Autor da ação</option>
                  <option value="membro">Membro da ação</option>
                </Select>

                <Button type="submit" disabled={salvando}>
                  {salvando ? "Vinculando..." : "Vincular"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">
              Usuários ainda não vinculados
            </h2>

            {usuariosSemVinculo.length === 0 ? (
              <Card>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Todos os usuários já estão vinculados a pelo menos uma ação.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 app-section-gap">
                {usuariosSemVinculo.map((usuario) => (
                  <Card key={usuario.id}>
                    <CardContent className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-semibold text-foreground">
                        {usuario.email}
                      </span>
                      <Badge variant="outline">{usuario.tipo}</Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">
              Vínculos por usuário
            </h2>

            {usuarios.length === 0 ? (
              <Card>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Nenhum usuário cadastrado.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid app-section-gap">
                {usuarios.map((usuario) => {
                  const meusVinculos = todosVinculos.filter(
                    (vinculo) => vinculo.userId === usuario.id
                  );

                  return (
                    <Card key={usuario.id}>
                      <CardContent className="flex flex-col gap-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-base font-semibold text-foreground">
                            {usuario.email}
                          </h3>
                          <Badge variant="outline">{usuario.tipo}</Badge>
                        </div>

                        {meusVinculos.length === 0 ? (
                          <p className="font-medium text-muted-foreground">
                            Nenhuma ação vinculada.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            {meusVinculos.map((vinculo) => (
                              <div
                                key={`${vinculo.tipoRelacionamento}-${vinculo.id}`}
                                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 p-3.5"
                              >
                                <div className="flex min-w-0 flex-col gap-1">
                                  <p className="truncate font-semibold text-foreground">
                                    {nomeAcao(vinculo.acaoId)}
                                  </p>
                                  <div>
                                    <Badge
                                      variant={
                                        vinculo.tipoRelacionamento ===
                                        "coordenador"
                                          ? "default"
                                          : vinculo.tipoRelacionamento ===
                                              "autor"
                                            ? "secondary"
                                            : "outline"
                                      }
                                    >
                                      {
                                        LABEL_POR_RELACIONAMENTO[
                                          vinculo.tipoRelacionamento
                                        ]
                                      }
                                    </Badge>
                                  </div>
                                </div>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  aria-label="Remover vínculo"
                                  onClick={() =>
                                    removerVinculo(
                                      vinculo.tipoRelacionamento,
                                      vinculo.id
                                    )
                                  }
                                >
                                  <Trash2 className="size-4 text-destructive" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </AppShell>
  );
}
