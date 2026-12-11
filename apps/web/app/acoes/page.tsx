
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Plus } from "lucide-react";

import {
  API_URL,
  Acao,
  fetchWithAuth,
  formatarStatus,
  formatarModalidade,
  hasMinRole,
  useCurrentUser,
} from "../common";

import { AppShell, PageHeader } from "@/components/AppShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/**
 * Formata datas recebidas da API.
 */
function formatarData(data?: string | null): string {
  if (!data) {
    return "Não informada";
  }

  const date = new Date(data);

  if (Number.isNaN(date.getTime())) {
    return "Data inválida";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export default function AcoesPage() {
  const router = useRouter();

  const {
    user,
    role,
    loading: userLoading,
  } = useCurrentUser();

  const [acoes, setAcoes] = useState<Acao[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  /**
   * PROFESSOR e GERENTE podem gerenciar ações.
   * MONITOR pode consultar as ações.
   */
  const podeGerenciar = hasMinRole(role, "PROFESSOR");

  /**
   * Redireciona usuários sem sessão válida para o login.
   */
  useEffect(() => {
    if (!userLoading && !user) {
      router.replace("/login");
    }
  }, [userLoading, user, router]);

  /**
   * Busca as ações extensionistas.
   */
  useEffect(() => {
    if (userLoading || !user) {
      return;
    }

    let active = true;

    async function carregarAcoes() {
      setLoading(true);
      setErro(null);

      try {
        const response = await fetchWithAuth(
          `${API_URL}/acoes-extensionistas`,
          {
            method: "GET",
            cache: "no-store",
          },
        );

        if (!response.ok) {
          if (response.status === 401) {
            localStorage.removeItem("token");

            window.dispatchEvent(
              new Event("njbv-auth-updated"),
            );

            router.replace("/login");
          }

          if (response.status === 403) {
            throw new Error(
              "Você não tem permissão para consultar estas ações.",
            );
          }

          throw new Error(
            `Erro na API: ${response.status} ${response.statusText}`,
          );
        }

        const data = await response.json();

        const lista: Acao[] = Array.isArray(data)
          ? data
          : Array.isArray(data?.acoes)
            ? data.acoes
            : [];

        if (active) {
          setAcoes(lista);
        }
      } catch (error) {
        console.error("Erro ao buscar ações:", error);

        if (active) {
          setErro(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar as ações.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    carregarAcoes();

    return () => {
      active = false;
    };
  }, [userLoading, user, router]);

  if (userLoading || (!user && loading)) {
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

  return (
    <AppShell>
      <div className="flex flex-col gap-4">
        {/* Botão de retorno */}
        <div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="size-4" />
              Voltar
            </Link>
          </Button>
        </div>

        {/* Cabeçalho */}
        <PageHeader
          title="Ações Extensionistas"
          description="Gerenciamento das ações extensionistas cadastradas no sistema."
          action={
            podeGerenciar ? (
              <Button asChild>
                <Link href="/acoes/novo">
                  <Plus className="size-4" />
                  Nova Ação
                </Link>
              </Button>
            ) : undefined
          }
        />
      </div>

      {/* Carregamento */}
      {loading && (
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Carregando ações...
            </p>
          </CardContent>
        </Card>
      )}

      {/* Erro */}
      {erro && (
        <Alert variant="destructive">
          <AlertDescription>
            Falha ao carregar ações: {erro}
          </AlertDescription>
        </Alert>
      )}

      {/* Lista vazia */}
      {!loading && !erro && acoes.length === 0 && (
        <Card>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Nenhuma ação cadastrada no banco de dados.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Lista de ações */}
      {!loading && !erro && acoes.length > 0 && (
        <div className="grid app-section-gap">
          {acoes.map((acao) => (
            <Card key={acao.id}>
              <CardContent className="flex flex-col gap-3">
                {/* Título e status */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-lg font-semibold text-primary">
                    {acao.titulo}
                  </h3>

                  <Badge variant="default">
                    {formatarStatus(acao.status)}
                  </Badge>
                </div>

                {/* Descrição */}
                <p className="text-sm leading-relaxed text-foreground">
                  {acao.descricao}
                </p>

                {/* Informações */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Badge variant="secondary">
                    Modalidade: {formatarModalidade(acao.modalidade)}
                  </Badge>

                  <Badge variant="secondary">
                    Carga horária: {acao.cargaHoraria}h
                  </Badge>

                  <Badge variant="secondary">
                    Início: {formatarData(acao.dataInicio)}
                  </Badge>

                  {acao.dataFim && (
                    <Badge variant="secondary">
                      Término: {formatarData(acao.dataFim)}
                    </Badge>
                  )}
                </div>

                {/* Edição */}
                {podeGerenciar && (
                  <div className="flex justify-end border-t pt-3">
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/acoes/${acao.id}/editar`}>
                        <Pencil className="size-4" />
                        Editar
                      </Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AppShell>
  );
}
