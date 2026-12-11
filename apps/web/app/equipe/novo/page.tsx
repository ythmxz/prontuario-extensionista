"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Users, HeartHandshake, Link2 } from "lucide-react";
import { API_URL } from "../../common";
import { AppShell, PageHeader, StatCard } from "@/components/AppShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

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

export default function EquipePage() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [acoes, setAcoes] = useState<Acao[]>([]);
  const [coordenadores, setCoordenadores] = useState<VinculoAcao[]>([]);
  const [autores, setAutores] = useState<VinculoAcao[]>([]);
  const [membros, setMembros] = useState<VinculoAcao[]>([]);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarDados() {
      try {
        setCarregando(true);
        setErro("");

        const [
          usuariosResponse,
          acoesResponse,
          coordenadoresResponse,
          autoresResponse,
          membrosResponse,
        ] = await Promise.all([
          fetch(`${API_URL}/users`, { cache: "no-store" }),
          fetch(`${API_URL}/acoes-extensionistas`, { cache: "no-store" }),
          fetch(`${API_URL}/coordenadores-acao`, { cache: "no-store" }),
          fetch(`${API_URL}/autores-acao`, { cache: "no-store" }),
          fetch(`${API_URL}/membros-acao`, { cache: "no-store" }),
        ]);

        if (
          !usuariosResponse.ok ||
          !acoesResponse.ok ||
          !coordenadoresResponse.ok ||
          !autoresResponse.ok ||
          !membrosResponse.ok
        ) {
          throw new Error("Não foi possível carregar os dados da equipe.");
        }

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

        setUsuarios(Array.isArray(usuariosData) ? usuariosData : []);
        setAcoes(Array.isArray(acoesData) ? acoesData : []);
        setCoordenadores(
          Array.isArray(coordenadoresData) ? coordenadoresData : []
        );
        setAutores(Array.isArray(autoresData) ? autoresData : []);
        setMembros(Array.isArray(membrosData) ? membrosData : []);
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

  const usuarioPorId = useMemo(
    () => new Map(usuarios.map((usuario) => [usuario.id, usuario])),
    [usuarios]
  );

  const totalVinculos = coordenadores.length + autores.length + membros.length;

  function renderListaUsuarios(
    titulo: string,
    lista: VinculoAcao[],
    badgeVariant: "default" | "secondary" | "outline"
  ) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {titulo} ({lista.length})
        </p>
        {lista.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhum vinculado.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {lista.map((vinculo) => {
              const usuario = usuarioPorId.get(vinculo.userId);
              return (
                <Badge key={vinculo.id} variant={badgeVariant}>
                  {usuario
                    ? `${usuario.email} (${usuario.tipo})`
                    : `Usuário #${vinculo.userId}`}
                </Badge>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <AppShell>
      <PageHeader
        title="Equipe"
        description="Visualização de coordenadores, autores e membros vinculados a cada ação extensionista."
        action={
          <Button asChild>
            <Link href="/membros/novo">
              <Plus className="size-4" />
              Vincular usuário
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
              title="Usuários"
              value={usuarios.length}
              icon={<Users className="size-5" />}
            />
            <StatCard
              title="Ações"
              value={acoes.length}
              icon={<HeartHandshake className="size-5" />}
            />
            <StatCard
              title="Vínculos"
              value={totalVinculos}
              icon={<Link2 className="size-5" />}
            />
          </div>

          <section className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold text-foreground sm:text-xl">
              Equipes por ação extensionista
            </h2>

            {acoes.length === 0 ? (
              <Card>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Nenhuma ação extensionista cadastrada.
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid app-section-gap">
                {acoes.map((acao) => {
                  const coordAcao = coordenadores.filter(
                    (item) => item.acaoId === acao.id
                  );
                  const autoresAcao = autores.filter(
                    (item) => item.acaoId === acao.id
                  );
                  const membrosAcao = membros.filter(
                    (item) => item.acaoId === acao.id
                  );

                  return (
                    <Card key={acao.id}>
                      <CardContent className="flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-base font-semibold text-foreground">
                            {acao.titulo}
                          </h3>
                          <Badge variant="default">
                            {formatarStatus(acao.status)}
                          </Badge>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                          {renderListaUsuarios(
                            "Coordenadores",
                            coordAcao,
                            "default"
                          )}
                          {renderListaUsuarios(
                            "Autores",
                            autoresAcao,
                            "secondary"
                          )}
                          {renderListaUsuarios(
                            "Membros",
                            membrosAcao,
                            "outline"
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
              <Link href="/membros">← Gerenciar vínculos de usuários</Link>
            </Button>
          </div>
        </>
      )}
    </AppShell>
  );
}
