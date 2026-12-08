"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Users, HeartHandshake, Link2 } from "lucide-react";
import { API_URL } from "../common";
import { AppShell, PageHeader, StatCard } from "@/components/AppShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type Membro = {
  id: number;
  tipo: string;
  matricula?: string | null;
  vinculo?: string | null;
  pessoaId: number;
  departamentoId?: number | null;
};

type Pessoa = {
  id: number;
  nome: string;
};

type Departamento = {
  id: number;
  nome: string;
};

type Acao = {
  id: number;
  titulo: string;
  status: string;
};

type EquipeAcao = {
  id: number;
  membroId: number;
  acaoId: number;
  papel: string;
  dataEntrada: string;
  dataSaida?: string | null;
  horasDedicadas?: number | null;
};

export default function EquipePage() {
  const [membros, setMembros] = useState<Membro[]>([]);
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [departamentos, setDepartamentos] = useState<Departamento[]>([]);
  const [acoes, setAcoes] = useState<Acao[]>([]);
  const [vinculos, setVinculos] = useState<EquipeAcao[]>([]);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarDados() {
      try {
        setCarregando(true);
        setErro("");

        const [
          membrosResponse,
          pessoasResponse,
          departamentosResponse,
          acoesResponse,
          vinculosResponse,
        ] = await Promise.all([
          fetch(`${API_URL}/membros-equipe`),
          fetch(`${API_URL}/pessoas`),
          fetch(`${API_URL}/departments`),
          fetch(`${API_URL}/acoes-extensionistas`),
          fetch(`${API_URL}/equipe-acoes`),
        ]);

        if (
          !membrosResponse.ok ||
          !pessoasResponse.ok ||
          !departamentosResponse.ok ||
          !acoesResponse.ok ||
          !vinculosResponse.ok
        ) {
          throw new Error("Não foi possível carregar os dados da equipe.");
        }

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

        setMembros(membrosData);
        setPessoas(pessoasData);
        setDepartamentos(departamentosData);
        setAcoes(acoesData);
        setVinculos(vinculosData);
      } catch (error) {
        setErro(
          error instanceof Error
            ? error.message
            : "Erro ao carregar a equipe."
        );
      } finally {
        setCarregando(false);
      }
    }

    carregarDados();
  }, []);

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

  const vinculosPorMembro = useMemo(() => {
    const mapa = new Map<number, EquipeAcao[]>();
    for (const vinculo of vinculos) {
      const atuais = mapa.get(vinculo.membroId) || [];
      atuais.push(vinculo);
      mapa.set(vinculo.membroId, atuais);
    }
    return mapa;
  }, [vinculos]);

  return (
    <AppShell>
      <PageHeader
        title="Equipe"
        description="Visualização dos membros da equipe e das ações extensionistas às quais estão vinculados."
        action={
          <Button asChild>
            <Link href="/membros/novo">
              <Plus className="size-4" />
              Cadastrar membro
            </Link>
          </Button>
        }
      />

      {erro && (
        <Alert variant="destructive">
          <AlertDescription>{erro}</AlertDescription>
        </Alert>
      )}

      {carregando ? (
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Carregando equipe...
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 app-section-gap">
            <StatCard
              title="Membros"
              value={membros.length}
              icon={<Users className="size-5" />}
            />
            <StatCard
              title="Ações"
              value={acoes.length}
              icon={<HeartHandshake className="size-5" />}
            />
            <StatCard
              title="Vínculos"
              value={vinculos.length}
              icon={<Link2 className="size-5" />}
            />
          </div>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">
              Membros da equipe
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
                  const pessoa = pessoaPorId.get(membro.pessoaId);
                  const departamento = membro.departamentoId
                    ? departamentoPorId.get(membro.departamentoId)
                    : undefined;
                  const membrosVinculos =
                    vinculosPorMembro.get(membro.id) || [];

                  return (
                    <Card key={membro.id}>
                      <CardContent className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                        <div className="flex flex-col gap-1">
                          <h3 className="text-base font-semibold text-foreground">
                            {pessoa?.nome || `Pessoa #${membro.pessoaId}`}
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            Tipo: {membro.tipo}
                          </p>
                          {membro.matricula && (
                            <p className="text-sm text-muted-foreground">
                              Matrícula: {membro.matricula}
                            </p>
                          )}
                          {membro.vinculo && (
                            <p className="text-sm text-muted-foreground">
                              Vínculo: {membro.vinculo}
                            </p>
                          )}
                          {departamento && (
                            <p className="text-sm text-muted-foreground">
                              Departamento: {departamento.nome}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col gap-2">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Ações vinculadas
                          </p>

                          {membrosVinculos.length === 0 ? (
                            <p className="text-sm text-destructive">
                              Não vinculado a nenhuma ação.
                            </p>
                          ) : (
                            <div className="flex flex-col gap-2">
                              {membrosVinculos.map((vinculo) => {
                                const acao = acaoPorId.get(vinculo.acaoId);
                                return (
                                  <div
                                    key={vinculo.id}
                                    className="rounded-xl border border-border bg-muted/40 p-3"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <p className="text-sm font-semibold text-foreground">
                                        {acao?.titulo ||
                                          `Ação #${vinculo.acaoId}`}
                                      </p>
                                      {acao && (
                                        <Badge variant="default">
                                          {acao.status}
                                        </Badge>
                                      )}
                                    </div>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                      Papel: {vinculo.papel}
                                    </p>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          <div>
            <Button asChild variant="link" className="px-0">
              <Link href="/membros">← Gerenciar membros e vínculos</Link>
            </Button>
          </div>
        </>
      )}
    </AppShell>
  );
}
