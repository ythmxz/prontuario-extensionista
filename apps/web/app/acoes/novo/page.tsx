
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import {
  API_URL,
  fetchWithAuth,
  hasMinRole,
  useCurrentUser,
} from "../../common";

import { AppShell, PageHeader } from "@/components/AppShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type CatalogItem = {
  id: number;
  nome: string;
};

type CatalogData = {
  tipos: CatalogItem[];
  locais: CatalogItem[];
  linhas: CatalogItem[];
};

/**
 * Extrai os registros retornados pelos endpoints de catálogo.
 */
function extractCatalog(data: unknown): CatalogItem[] {
  let items: unknown[] = [];

  if (Array.isArray(data)) {
    items = data;
  } else if (typeof data === "object" && data !== null) {
    const record = data as Record<string, unknown>;

    const collection = Object.values(record).find(
      (value) => Array.isArray(value),
    );

    if (Array.isArray(collection)) {
      items = collection;
    }
  }

  return items.filter((item): item is CatalogItem => {
    if (typeof item !== "object" || item === null) {
      return false;
    }

    const record = item as Record<string, unknown>;

    return (
      typeof record.id === "number" &&
      Number.isSafeInteger(record.id) &&
      record.id > 0 &&
      typeof record.nome === "string"
    );
  });
}

/**
 * Obtém a mensagem de erro devolvida pela API.
 */
async function getErrorMessage(
  response: Response,
): Promise<string> {
  const contentType = response.headers.get("content-type");

  if (contentType?.includes("application/json")) {
    const data: unknown = await response.json();

    if (
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
    ) {
      return data.message;
    }
  } else {
    const text = await response.text();

    if (text.trim()) {
      return text;
    }
  }

  return `Erro na requisição (${response.status}).`;
}

function validarId(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) {
    return null;
  }

  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0
    ? id
    : null;
}

export default function NovaAcaoPage() {
  const router = useRouter();

  const {
    user,
    role,
    loading: loadingUser,
  } = useCurrentUser();

  const podeCriar = hasMinRole(role, "PROFESSOR");

  // ========================================================
  // CAMPOS DO FORMULÁRIO
  // ========================================================

  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");

  const [tipoAcaoId, setTipoAcaoId] = useState("");
  const [localId, setLocalId] = useState("");
  const [linhaAtuacaoId, setLinhaAtuacaoId] = useState("");

  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");

  const [cargaHoraria, setCargaHoraria] = useState("");
  const [modalidade, setModalidade] = useState("PRESENCIAL");
  const [publicoAlvo, setPublicoAlvo] = useState("");
  const [status, setStatus] = useState("PLANEJADA");

  // ========================================================
  // CATÁLOGOS
  // ========================================================

  const [catalogos, setCatalogos] = useState<CatalogData>({
    tipos: [],
    locais: [],
    linhas: [],
  });

  const [carregandoCatalogos, setCarregandoCatalogos] =
    useState(true);

  const [erroCatalogos, setErroCatalogos] =
    useState<string | null>(null);

  const [avisoLinha, setAvisoLinha] =
    useState<string | null>(null);

  // ========================================================
  // ESTADOS DA PÁGINA
  // ========================================================

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  // ========================================================
  // AUTENTICAÇÃO
  // ========================================================

  useEffect(() => {
    if (!loadingUser && !user) {
      router.replace("/login");
    }
  }, [loadingUser, user, router]);

  // ========================================================
  // CARREGAMENTO DOS CATÁLOGOS
  // ========================================================

  useEffect(() => {
    if (loadingUser || !user || !podeCriar) {
      return;
    }

    let active = true;
    const controller = new AbortController();

    async function carregarCatalogos() {
      setCarregandoCatalogos(true);
      setErroCatalogos(null);
      setAvisoLinha(null);

      try {
        const [tiposResponse, locaisResponse, linhasResponse] =
          await Promise.all([
            fetchWithAuth(`${API_URL}/tipos-acao`, {
              cache: "no-store",
              signal: controller.signal,
            }),
            fetchWithAuth(`${API_URL}/locais-acao`, {
              cache: "no-store",
              signal: controller.signal,
            }),
            fetchWithAuth(`${API_URL}/linhas-atuacao`, {
              cache: "no-store",
              signal: controller.signal,
            }).catch(() => null),
          ]);

        if (
          tiposResponse.status === 401 ||
          locaisResponse.status === 401 ||
          linhasResponse?.status === 401
        ) {
          localStorage.removeItem("token");

          window.dispatchEvent(
            new Event("njbv-auth-updated"),
          );

          router.replace("/login");
          return;
        }

        if (!tiposResponse.ok) {
          throw new Error(
            `Não foi possível carregar os tipos de ação: ${await getErrorMessage(tiposResponse)}`,
          );
        }

        if (!locaisResponse.ok) {
          throw new Error(
            `Não foi possível carregar os locais: ${await getErrorMessage(locaisResponse)}`,
          );
        }

        const tiposData: unknown = await tiposResponse.json();
        const locaisData: unknown = await locaisResponse.json();

        let linhas: CatalogItem[] = [];

        if (linhasResponse?.ok) {
          const linhasData: unknown = await linhasResponse.json();
          linhas = extractCatalog(linhasData);
        } else {
          setAvisoLinha(
            "Não foi possível carregar as linhas de atuação. A ação poderá ser cadastrada sem uma linha vinculada.",
          );
        }

        if (!active) return;

        const novosCatalogos = {
          tipos: extractCatalog(tiposData),
          locais: extractCatalog(locaisData),
          linhas,
        };

        setCatalogos(novosCatalogos);

        if (novosCatalogos.tipos.length === 0) {
          throw new Error(
            "Nenhum tipo de ação foi encontrado no banco de dados.",
          );
        }

        if (novosCatalogos.locais.length === 0) {
          throw new Error(
            "Nenhum local de ação foi encontrado no banco de dados.",
          );
        }
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "AbortError"
        ) {
          return;
        }

        if (active) {
          setErroCatalogos(
            error instanceof Error
              ? error.message
              : "Erro ao carregar os dados auxiliares.",
          );
        }
      } finally {
        if (active) {
          setCarregandoCatalogos(false);
        }
      }
    }

    carregarCatalogos();

    return () => {
      active = false;
      controller.abort();
    };
  }, [loadingUser, user, podeCriar, router]);

  // ========================================================
  // CADASTRO DA AÇÃO
  // ========================================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!podeCriar) {
      setErro("Você não tem permissão para cadastrar ações.");
      return;
    }

    if (carregandoCatalogos || erroCatalogos) {
      setErro("Os dados necessários ainda não estão disponíveis.");
      return;
    }

    setLoading(true);
    setErro(null);
    setSucesso(false);

    try {
      // ----------------------------------------------
      // VALIDAÇÃO DOS CAMPOS
      // ----------------------------------------------

      if (!titulo.trim()) {
        throw new Error("Informe o título da ação.");
      }

      if (titulo.trim().length > 200) {
        throw new Error("O título deve ter no máximo 200 caracteres.");
      }

      if (!descricao.trim()) {
        throw new Error("Informe a descrição da ação.");
      }

      const tipoId = validarId(tipoAcaoId);

      if (tipoId === null) {
        throw new Error("Selecione um tipo de ação válido.");
      }

      if (!catalogos.tipos.some((item) => item.id === tipoId)) {
        throw new Error("O tipo de ação selecionado não existe.");
      }

      const local = validarId(localId);

      if (local === null) {
        throw new Error("Selecione um local válido.");
      }

      if (!catalogos.locais.some((item) => item.id === local)) {
        throw new Error("O local selecionado não existe.");
      }

      const linhaId = linhaAtuacaoId
        ? validarId(linhaAtuacaoId)
        : null;

      if (linhaAtuacaoId && linhaId === null) {
        throw new Error("Selecione uma linha de atuação válida.");
      }

      if (
        linhaId !== null &&
        !catalogos.linhas.some((item) => item.id === linhaId)
      ) {
        throw new Error("A linha de atuação selecionada não existe.");
      }

      if (!dataInicio) {
        throw new Error("Informe a data de início.");
      }

      if (dataFim && dataFim < dataInicio) {
        throw new Error(
          "A data de término não pode ser anterior à data de início.",
        );
      }

      const carga = Number(cargaHoraria);

      if (
        !Number.isFinite(carga) ||
        carga <= 0 ||
        carga > 9999.9 ||
        Math.abs(carga * 10 - Math.round(carga * 10)) > 1e-8
      ) {
        throw new Error(
          "A carga horária deve ser positiva, com no máximo uma casa decimal.",
        );
      }

      if (
        !["PRESENCIAL", "REMOTO", "HIBRIDO"].includes(modalidade)
      ) {
        throw new Error("Selecione uma modalidade válida.");
      }

      if (!publicoAlvo.trim()) {
        throw new Error("Informe o público-alvo.");
      }

      if (publicoAlvo.trim().length > 200) {
        throw new Error(
          "O público-alvo deve ter no máximo 200 caracteres.",
        );
      }

      if (
        ![
          "PLANEJADA",
          "EM_ANDAMENTO",
          "CONCLUIDA",
          "CANCELADA",
        ].includes(status)
      ) {
        throw new Error("Selecione um status válido.");
      }

      // ----------------------------------------------
      // PAYLOAD
      // ----------------------------------------------

      const payload = {
        titulo: titulo.trim(),
        descricao: descricao.trim(),

        tipoAcaoId: tipoId,
        localId: local,
        linhaAtuacaoId: linhaId,

        // A API espera YYYY-MM-DD.
        dataInicio,
        dataFim: dataFim || null,

        cargaHoraria: carga,
        modalidade,
        publicoAlvo: publicoAlvo.trim(),
        status,
      };

      // ----------------------------------------------
      // REQUISIÇÃO
      // ----------------------------------------------

      const response = await fetchWithAuth(
        `${API_URL}/acoes-extensionistas`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );

      if (response.status === 401) {
        localStorage.removeItem("token");

        window.dispatchEvent(
          new Event("njbv-auth-updated"),
        );

        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(await getErrorMessage(response));
      }

      setSucesso(true);

      router.push("/acoes");
      router.refresh();
    } catch (error) {
      setErro(
        error instanceof Error
          ? error.message
          : "Erro desconhecido ao cadastrar a ação.",
      );
    } finally {
      setLoading(false);
    }
  }

  // ========================================================
  // RENDERIZAÇÃO
  // ========================================================

  if (loadingUser) {
    return (
      <AppShell>
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Verificando autenticação...
            </p>
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  if (!user) {
    return null;
  }

  if (!podeCriar) {
    return (
      <AppShell>
        <PageHeader
          title="Cadastrar Nova Ação Extensionista"
          description="Cadastro de ações extensionistas."
          backHref="/acoes"
          backLabel="Voltar para ações"
        />

        <Alert variant="destructive">
          <AlertDescription>
            Você não tem permissão para cadastrar ações extensionistas.
            Essa operação está disponível para professores e gerentes.
          </AlertDescription>
        </Alert>
      </AppShell>
    );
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

      {avisoLinha && (
        <Alert>
          <AlertDescription>{avisoLinha}</AlertDescription>
        </Alert>
      )}

      {erroCatalogos && (
        <Alert variant="destructive">
          <AlertDescription>
            {erroCatalogos}
          </AlertDescription>
        </Alert>
      )}

      {sucesso && (
        <Alert>
          <AlertDescription>
            Ação cadastrada com sucesso!
          </AlertDescription>
        </Alert>
      )}

      <Card className="max-w-3xl">
        <CardContent>
          {carregandoCatalogos ? (
            <p className="text-sm text-muted-foreground">
              Carregando tipos, locais e linhas de atuação...
            </p>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-4"
            >
              {/* TÍTULO */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="titulo">Título *</Label>

                <Input
                  id="titulo"
                  type="text"
                  value={titulo}
                  onChange={(event) =>
                    setTitulo(event.target.value)
                  }
                  placeholder="Ex.: Programa de Reforço Escolar Comunitário"
                  maxLength={200}
                  required
                  disabled={loading}
                />
              </div>

              {/* DESCRIÇÃO */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="descricao">Descrição *</Label>

                <Textarea
                  id="descricao"
                  value={descricao}
                  onChange={(event) =>
                    setDescricao(event.target.value)
                  }
                  placeholder="Descreva a ação extensionista"
                  rows={4}
                  required
                  disabled={loading}
                />
              </div>

              {/* TIPO E LOCAL */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="tipoAcaoId">
                    Tipo de ação *
                  </Label>

                  <Select
                    id="tipoAcaoId"
                    value={tipoAcaoId}
                    onChange={(event) =>
                      setTipoAcaoId(event.target.value)
                    }
                    required
                    disabled={loading}
                  >
                    <option value="">
                      Selecione o tipo
                    </option>

                    {catalogos.tipos.map((tipo) => (
                      <option
                        key={tipo.id}
                        value={tipo.id}
                      >
                        {tipo.nome}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="localId">Local *</Label>

                  <Select
                    id="localId"
                    value={localId}
                    onChange={(event) =>
                      setLocalId(event.target.value)
                    }
                    required
                    disabled={loading}
                  >
                    <option value="">
                      Selecione o local
                    </option>

                    {catalogos.locais.map((local) => (
                      <option
                        key={local.id}
                        value={local.id}
                      >
                        {local.nome}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              {/* LINHA DE ATUAÇÃO */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="linhaAtuacaoId">
                  Linha de atuação
                </Label>

                <Select
                  id="linhaAtuacaoId"
                  value={linhaAtuacaoId}
                  onChange={(event) =>
                    setLinhaAtuacaoId(event.target.value)
                  }
                  disabled={loading}
                >
                  <option value="">
                    Nenhuma linha de atuação
                  </option>

                  {catalogos.linhas.map((linha) => (
                    <option
                      key={linha.id}
                      value={linha.id}
                    >
                      {linha.nome}
                    </option>
                  ))}
                </Select>
              </div>

              {/* DATAS */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="dataInicio">
                    Data de início *
                  </Label>

                  <Input
                    id="dataInicio"
                    type="date"
                    value={dataInicio}
                    onChange={(event) =>
                      setDataInicio(event.target.value)
                    }
                    required
                    disabled={loading}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="dataFim">
                    Data de término
                  </Label>

                  <Input
                    id="dataFim"
                    type="date"
                    value={dataFim}
                    min={dataInicio || undefined}
                    onChange={(event) =>
                      setDataFim(event.target.value)
                    }
                    disabled={loading}
                  />
                </div>
              </div>

              {/* CARGA HORÁRIA */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="cargaHoraria">
                  Carga horária *
                </Label>

                <Input
                  id="cargaHoraria"
                  type="number"
                  min="0.1"
                  max="9999.9"
                  step="0.1"
                  value={cargaHoraria}
                  onChange={(event) =>
                    setCargaHoraria(event.target.value)
                  }
                  placeholder="Ex.: 40.5"
                  required
                  disabled={loading}
                />
              </div>

              {/* MODALIDADE E STATUS */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="modalidade">
                    Modalidade *
                  </Label>

                  <Select
                    id="modalidade"
                    value={modalidade}
                    onChange={(event) =>
                      setModalidade(event.target.value)
                    }
                    required
                    disabled={loading}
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
                    onChange={(event) =>
                      setStatus(event.target.value)
                    }
                    required
                    disabled={loading}
                  >
                    <option value="PLANEJADA">Planejada</option>
                    <option value="EM_ANDAMENTO">Em andamento</option>
                    <option value="CONCLUIDA">Concluída</option>
                    <option value="CANCELADA">Cancelada</option>
                  </Select>
                </div>
              </div>

              {/* PÚBLICO-ALVO */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="publicoAlvo">
                  Público-alvo *
                </Label>

                <Input
                  id="publicoAlvo"
                  type="text"
                  value={publicoAlvo}
                  onChange={(event) =>
                    setPublicoAlvo(event.target.value)
                  }
                  placeholder="Ex.: Crianças e adolescentes"
                  maxLength={200}
                  required
                  disabled={loading}
                />
              </div>

              {/* BOTÕES */}
              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <Button
                  asChild
                  variant="secondary"
                  disabled={loading}
                >
                  <Link href="/acoes">Cancelar</Link>
                </Button>

                <Button
                  type="submit"
                  disabled={
                    loading ||
                    carregandoCatalogos ||
                    Boolean(erroCatalogos)
                  }
                >
                  {loading ? "Cadastrando..." : "Cadastrar ação"}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
