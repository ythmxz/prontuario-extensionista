"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { API_URL } from "@/app/common";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type Pessoa = {
  id: number;
  nome: string;
  cpf: string;
};

type Departamento = {
  id: number;
  nome: string;
  sigla: string;
};

type Membro = {
  id: number;
  pessoaId: number;
  departamentoId?: number | null;
  tipo: string;
  matricula?: string | null;
  vinculo?: string | null;
};

type Acao = {
  id: number;
  titulo: string;
  status: string;
  dataInicio?: string;
  dataFim?: string | null;
};

type EquipeAcao = {
  id: number;
  membroId: number;
  acaoId: number;
  papel: string;
  dataEntrada: string;
  dataSaida?: string | null;
  horasDedicadas?: number | string | null;
};

function formatarData(data?: string | null) {
  if (!data) return "Não informada";
  const valor = new Date(data);
  if (Number.isNaN(valor.getTime())) return data;
  return valor.toLocaleDateString("pt-BR");
}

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
  const [membros, setMembros] = useState<Membro[]>([]);
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [departamentos, setDepartamentos] = useState<Departamento[]>([]);
  const [acoes, setAcoes] = useState<Acao[]>([]);
  const [vinculos, setVinculos] = useState<EquipeAcao[]>([]);
  const [membroId, setMembroId] = useState("");
  const [acaoId, setAcaoId] = useState("");
  const [papel, setPapel] = useState("");
  const [dataEntrada, setDataEntrada] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const [horasDedicadas, setHorasDedicadas] = useState("");
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const pessoaPorId = useMemo(
    () => new Map(pessoas.map((pessoa) => [pessoa.id, pessoa])),
    [pessoas]
  );

  const departamentoPorId = useMemo(
    () =>
      new Map(departamentos.map((departamento) => [departamento.id, departamento])),
    [departamentos]
  );

  const acaoPorId = useMemo(
    () => new Map(acoes.map((acao) => [acao.id, acao])),
    [acoes]
  );

  const fetchAllData = useCallback(async () => {
    const [
      membrosResponse,
      pessoasResponse,
      departamentosResponse,
      acoesResponse,
      vinculosResponse,
    ] = await Promise.all([
      fetch(`${API_URL}/membros-equipe`, { cache: "no-store" }),
      fetch(`${API_URL}/pessoas`, { cache: "no-store" }),
      fetch(`${API_URL}/departments`, { cache: "no-store" }),
      fetch(`${API_URL}/acoes-extensionistas`, { cache: "no-store" }),
      fetch(`${API_URL}/equipe-acoes`, { cache: "no-store" }),
    ]);

    if (!membrosResponse.ok) throw new Error("Erro ao carregar membros.");
    if (!pessoasResponse.ok) throw new Error("Erro ao carregar pessoas.");
    if (!departamentosResponse.ok) {
      throw new Error("Erro ao carregar departamentos.");
    }
    if (!acoesResponse.ok) throw new Error("Erro ao carregar ações.");
    if (!vinculosResponse.ok) throw new Error("Erro ao carregar vínculos.");

    const [
      membrosData,
      pessoasData,
      departamentosData,
      acoesData,
      vinculosData,
    ] = await Promise.all([
      membrosResponse.json(),
      pessoasResponse.json(),
      departamentosResponse.json(),
      acoesResponse.json(),
      vinculosResponse.json(),
    ]);

    return {
      membros: Array.isArray(membrosData) ? membrosData : [],
      pessoas: Array.isArray(pessoasData) ? pessoasData : [],
      departamentos: Array.isArray(departamentosData) ? departamentosData : [],
      acoes: Array.isArray(acoesData) ? acoesData : [],
      vinculos: Array.isArray(vinculosData) ? vinculosData : [],
    };
  }, []);

  useEffect(() => {
    let ignore = false;

    fetchAllData()
      .then((res) => {
        if (ignore) return;
        setMembros(res.membros);
        setPessoas(res.pessoas);
        setDepartamentos(res.departamentos);
        setAcoes(res.acoes);
        setVinculos(res.vinculos);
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

  const membrosSemVinculo = membros.filter(
    (membro) => !vinculos.some((vinculo) => vinculo.membroId === membro.id)
  );

  async function vincularMembro(event: FormEvent) {
    event.preventDefault();
    setErro("");
    setSucesso("");

    if (!membroId || !acaoId || !papel.trim() || !dataEntrada) {
      setErro("Preencha membro, ação, papel e data de entrada.");
      return;
    }

    const jaVinculado = vinculos.some(
      (vinculo) =>
        vinculo.membroId === Number(membroId) &&
        vinculo.acaoId === Number(acaoId)
    );

    if (jaVinculado) {
      setErro("Este membro já está vinculado a esta ação.");
      return;
    }

    try {
      setSalvando(true);

      const body: Record<string, unknown> = {
        membroId: Number(membroId),
        acaoId: Number(acaoId),
        papel: papel.trim(),
        dataEntrada,
      };

      if (horasDedicadas.trim()) {
        body.horasDedicadas = Number(horasDedicadas);
      }

      const response = await fetch(`${API_URL}/equipe-acoes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.message || "Erro ao vincular membro.");
      }

      setSucesso("Membro vinculado à ação com sucesso.");
      setMembroId("");
      setAcaoId("");
      setPapel("");
      setHorasDedicadas("");

      const refreshed = await fetchAllData();
      setMembros(refreshed.membros);
      setPessoas(refreshed.pessoas);
      setDepartamentos(refreshed.departamentos);
      setAcoes(refreshed.acoes);
      setVinculos(refreshed.vinculos);
    } catch (error) {
      setErro(
        error instanceof Error ? error.message : "Erro ao vincular membro."
      );
    } finally {
      setSalvando(false);
    }
  }

  function nomePessoa(pessoaId: number) {
    return pessoaPorId.get(pessoaId)?.nome || `Pessoa #${pessoaId}`;
  }

  function nomeDepartamento(departamentoId?: number | null) {
    if (!departamentoId) return "Sem departamento";
    const departamento = departamentoPorId.get(departamentoId);
    if (!departamento) return `Departamento #${departamentoId}`;
    return `${departamento.nome} (${departamento.sigla})`;
  }

  function nomeAcao(acaoIdValue: number) {
    return acaoPorId.get(acaoIdValue)?.titulo || `Ação #${acaoIdValue}`;
  }

  return (
    <AppShell>
      <PageHeader
        title="Membros da Equipe"
        description="Cadastre membros e faça a vinculação deles às ações extensionistas."
        action={
          <Button asChild>
            <Link href="/membros/novo">
              <Plus className="size-4" />
              Cadastrar novo membro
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
              <CardTitle>Vincular membro a uma ação</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={vincularMembro}
                className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
              >
                <Select
                  value={membroId}
                  onChange={(event) => setMembroId(event.target.value)}
                  required
                >
                  <option value="">Selecione o membro</option>
                  {membros.map((membro) => (
                    <option key={membro.id} value={membro.id}>
                      {nomePessoa(membro.pessoaId)}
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

                <Input
                  placeholder="Papel na ação"
                  value={papel}
                  onChange={(event) => setPapel(event.target.value)}
                  required
                />

                <Input
                  type="date"
                  value={dataEntrada}
                  onChange={(event) => setDataEntrada(event.target.value)}
                  required
                />

                <Input
                  type="number"
                  min="0"
                  step="0.1"
                  placeholder="Horas dedicadas"
                  value={horasDedicadas}
                  onChange={(event) => setHorasDedicadas(event.target.value)}
                />

                <Button type="submit" disabled={salvando}>
                  {salvando ? "Vinculando..." : "Vincular"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">
              Membros ainda não vinculados
            </h2>

            {membrosSemVinculo.length === 0 ? (
              <Card>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Todos os membros já estão vinculados a pelo menos uma ação.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 app-section-gap">
                {membrosSemVinculo.map((membro) => (
                  <Card key={membro.id}>
                    <CardContent className="flex flex-col gap-1 text-sm">
                      <h3 className="text-base font-semibold text-foreground">
                        {nomePessoa(membro.pessoaId)}
                      </h3>
                      <p className="text-muted-foreground">
                        Tipo: {membro.tipo}
                      </p>
                      <p className="text-muted-foreground">
                        Departamento: {nomeDepartamento(membro.departamentoId)}
                      </p>
                      {membro.matricula && (
                        <p className="text-muted-foreground">
                          Matrícula: {membro.matricula}
                        </p>
                      )}
                      {membro.vinculo && (
                        <p className="text-muted-foreground">
                          Vínculo: {membro.vinculo}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">
              Membros vinculados às ações
            </h2>

            {membros.length === 0 ? (
              <Card>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Nenhum membro cadastrado.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid app-section-gap">
                {membros.map((membro) => {
                  const meusVinculos = vinculos.filter(
                    (vinculo) => vinculo.membroId === membro.id
                  );

                  return (
                    <Card key={membro.id}>
                      <CardContent className="flex flex-col gap-3 text-sm">
                        <div className="flex flex-col gap-1">
                          <h3 className="text-base font-semibold text-foreground">
                            {nomePessoa(membro.pessoaId)}
                          </h3>
                          <p className="text-muted-foreground">
                            Tipo: {membro.tipo}
                          </p>
                          <p className="text-muted-foreground">
                            Departamento:{" "}
                            {nomeDepartamento(membro.departamentoId)}
                          </p>
                          {membro.matricula && (
                            <p className="text-muted-foreground">
                              Matrícula: {membro.matricula}
                            </p>
                          )}
                          {membro.vinculo && (
                            <p className="text-muted-foreground">
                              Vínculo: {membro.vinculo}
                            </p>
                          )}
                        </div>

                        {meusVinculos.length === 0 ? (
                          <p className="font-medium text-muted-foreground">
                            Nenhuma ação vinculada.
                          </p>
                        ) : (
                          <div className="flex flex-col gap-2">
                            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                              Ações vinculadas
                            </p>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                              {meusVinculos.map((vinculo) => (
                                <div
                                  key={vinculo.id}
                                  className="rounded-xl border border-border bg-muted/40 p-3.5"
                                >
                                  <p className="font-semibold text-foreground">
                                    {nomeAcao(vinculo.acaoId)}
                                  </p>
                                  <p className="mt-1 text-xs text-muted-foreground">
                                    Papel: {vinculo.papel}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    Entrada: {formatarData(vinculo.dataEntrada)}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    Saída: {formatarData(vinculo.dataSaida)}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    Horas dedicadas:{" "}
                                    {vinculo.horasDedicadas ?? "Não informado"}
                                  </p>
                                </div>
                              ))}
                            </div>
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
