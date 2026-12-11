
"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FileText, Search, Plus, Eye, EyeOff } from "lucide-react";
import { API_URL, getWithAuth } from "../common";
import { AppShell, PageHeader, StatCard } from "@/components/AppShell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// ==========================================================
// TIPOS
// ==========================================================

type AtendimentoResumo = {
  id: number;
  dataAtendimento: string;
  tipoAtendimento: string;
  motivoConsulta: string;
};

type Prontuario = {
  id: number;
  pacienteId: number;
  numeroProntuario: string;
  dataAbertura: string;
  tipoSanguineo?: string | null;
  alergias?: string | null;
  obsGerais?: string | null;
  paciente: {
    pessoa: {
      nome: string;
      cpf: string;
      email?: string | null;
    };
  };
  atendimentos: AtendimentoResumo[];
};

// ==========================================================
// CONFIGURAÇÕES
// ==========================================================

const TIPOS: Record<string, string> = {
  CONSULTA: "Consulta",
  TRIAGEM: "Triagem",
  ORIENTACAO: "Orientação",
  ACOMPANHAMENTO: "Acompanhamento",
  OUTRO: "Outro",
};

// ==========================================================
// FORMATAÇÃO
// ==========================================================

function formatarData(data?: string | null) {
  if (!data) return "-";

  const valor = new Date(data);

  return Number.isNaN(valor.getTime())
    ? data
    : valor.toLocaleDateString("pt-BR");
}

function mesmoDia(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

// ==========================================================
// PÁGINA PRINCIPAL
// ==========================================================

export default function Prontuarios() {
  const [prontuarios, setProntuarios] = useState<Prontuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState<number | null>(null);

  // ========================================================
  // CARREGAMENTO DOS PRONTUÁRIOS
  // ========================================================

  useEffect(() => {
    let active = true;

    async function carregar() {
      try {
        setErro("");

        // Utiliza o helper para enviar automaticamente
        // o token JWT armazenado no localStorage.
        const response = await getWithAuth(
          `${API_URL}/prontuarios`,
          {
            cache: "no-store",
          },
        );

        if (!active) return;

        if (!response.ok) {
          throw new Error(
            `Erro ao carregar prontuários: ${response.status} ${response.statusText}`,
          );
        }

        const data: unknown = await response.json();

        if (!active) return;

        setProntuarios(
          Array.isArray(data) ? (data as Prontuario[]) : [],
        );
      } catch (error) {
        if (!active) return;

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os prontuários.",
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    carregar();

    return () => {
      active = false;
    };
  }, []);

  // ========================================================
  // BUSCA
  // ========================================================

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();

    if (!termo) return prontuarios;

    return prontuarios.filter((p) => {
      const { nome, cpf, email } = p.paciente.pessoa;

      return (
        nome.toLowerCase().includes(termo) ||
        cpf.includes(termo) ||
        (email?.toLowerCase().includes(termo) ?? false) ||
        p.numeroProntuario.toLowerCase().includes(termo)
      );
    });
  }, [prontuarios, busca]);

  // ========================================================
  // INDICADORES
  // ========================================================

  const hoje = new Date();

  const atualizadosHoje = prontuarios.filter((p) =>
    p.atendimentos.some((a) =>
      mesmoDia(new Date(a.dataAtendimento), hoje),
    ),
  ).length;

  const comAtendimentos = prontuarios.filter(
    (p) => p.atendimentos.length > 0,
  ).length;

  const semAtendimentos = prontuarios.length - comAtendimentos;

  const valor = (n: number) => (loading ? "-" : n);

  // ========================================================
  // INTERFACE
  // ========================================================

  return (
    <AppShell>
      <PageHeader
        title="Prontuários"
        description="Acompanhe registros e históricos de atendimento"
        action={
          <Button asChild>
            <Link href="/prontuarios/novo">
              <Plus className="size-4" />
              Novo Prontuário
            </Link>
          </Button>
        }
      />

      {/* INDICADORES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 app-section-gap">
        <StatCard
          title="Prontuários"
          value={valor(prontuarios.length)}
          icon={<FileText className="size-5" />}
          accentColor="#2563eb"
        />

        <StatCard
          title="Atualizados Hoje"
          value={valor(atualizadosHoje)}
          icon={<FileText className="size-5" />}
          accentColor="#16a34a"
        />

        <StatCard
          title="Com Atendimentos"
          value={valor(comAtendimentos)}
          icon={<FileText className="size-5" />}
          accentColor="#ea580c"
        />

        <StatCard
          title="Sem Atendimentos"
          value={valor(semAtendimentos)}
          icon={<FileText className="size-5" />}
          accentColor="#9333ea"
        />
      </div>

      {/* BUSCA */}
      <div className="relative w-full sm:max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />

        <Input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar prontuário..."
          aria-label="Buscar prontuário"
          className="bg-card pl-10"
        />
      </div>

      {/* ERROS */}
      {erro && (
        <Alert variant="destructive">
          <AlertTitle>Erro ao carregar prontuários</AlertTitle>
          <AlertDescription>{erro}</AlertDescription>
        </Alert>
      )}

      {/* LISTAGEM */}
      <Card>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">
              Carregando prontuários...
            </p>
          ) : filtrados.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum prontuário encontrado.
            </p>
          ) : (
            <>
              {/* TABELA DESKTOP / TABLET */}
              <div className="hidden md:block">
                <Table className="min-w-[720px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Paciente</TableHead>
                      <TableHead>Nº Prontuário</TableHead>
                      <TableHead>Última Atualização</TableHead>
                      <TableHead>Tipo Sanguíneo</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">
                        Ações
                      </TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {filtrados.map((prontuario) => (
                      <RecordRow
                        key={prontuario.id}
                        prontuario={prontuario}
                        aberto={aberto === prontuario.id}
                        onToggle={() =>
                          setAberto(
                            aberto === prontuario.id
                              ? null
                              : prontuario.id,
                          )
                        }
                      />
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* CARDS MOBILE */}
              <div className="flex flex-col gap-3.5 md:hidden">
                {filtrados.map((prontuario) => (
                  <MobileRecordCard
                    key={prontuario.id}
                    prontuario={prontuario}
                    aberto={aberto === prontuario.id}
                    onToggle={() =>
                      setAberto(
                        aberto === prontuario.id
                          ? null
                          : prontuario.id,
                      )
                    }
                  />
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}

// ==========================================================
// DETALHES DO PRONTUÁRIO
// ==========================================================

function RecordDetails({
  prontuario,
}: {
  prontuario: Prontuario;
}) {
  const { pessoa } = prontuario.paciente;
  const comAtendimentos = prontuario.atendimentos.length > 0;

  return (
    <div className="rounded-xl bg-muted/60 p-4 text-sm leading-relaxed text-foreground">
      <div>
        <strong>Abertura:</strong>{" "}
        {formatarData(prontuario.dataAbertura)}
      </div>

      <div>
        <strong>CPF:</strong> {pessoa.cpf}
      </div>

      <div>
        <strong>Alergias:</strong>{" "}
        {prontuario.alergias || "Não informadas"}
      </div>

      <div>
        <strong>Observações gerais:</strong>{" "}
        {prontuario.obsGerais || "Nenhuma"}
      </div>

      <h4 className="mt-4 mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Histórico de atendimentos
      </h4>

      {comAtendimentos ? (
        <div className="flex flex-col divide-y divide-border">
          {prontuario.atendimentos.map((a) => (
            <div
              key={a.id}
              className="py-2 first:pt-0 last:pb-0"
            >
              <strong className="text-foreground">
                {formatarData(a.dataAtendimento)} —{" "}
                {TIPOS[a.tipoAtendimento] ?? a.tipoAtendimento}
              </strong>

              <p className="text-xs text-muted-foreground">
                {a.motivoConsulta}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          Nenhum atendimento registrado.
        </p>
      )}
    </div>
  );
}

// ==========================================================
// CARD MOBILE
// ==========================================================

function MobileRecordCard({
  prontuario,
  aberto,
  onToggle,
}: {
  prontuario: Prontuario;
  aberto: boolean;
  onToggle: () => void;
}) {
  const { pessoa } = prontuario.paciente;
  const ultimo = prontuario.atendimentos[0];

  const comAtendimentos = prontuario.atendimentos.length > 0;

  return (
    <article className="rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar
            fallback={pessoa.nome.charAt(0).toUpperCase()}
          />

          <div className="min-w-0">
            <p className="break-words font-semibold text-foreground">
              {pessoa.nome}
            </p>

            <p className="break-words text-xs text-muted-foreground">
              {pessoa.email || `CPF: ${pessoa.cpf}`}
            </p>
          </div>
        </div>

        <Badge variant={comAtendimentos ? "success" : "warning"}>
          {comAtendimentos
            ? `${prontuario.atendimentos.length} ${
                prontuario.atendimentos.length === 1
                  ? "atendimento"
                  : "atendimentos"
              }`
            : "Sem atendimentos"}
        </Badge>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-border pt-3 text-xs sm:grid-cols-3">
        <div>
          <span className="block text-muted-foreground">
            Nº Prontuário
          </span>

          <strong className="text-sm text-foreground">
            {prontuario.numeroProntuario}
          </strong>
        </div>

        <div>
          <span className="block text-muted-foreground">
            Última Atualização
          </span>

          <strong className="text-sm text-foreground">
            {formatarData(
              ultimo
                ? ultimo.dataAtendimento
                : prontuario.dataAbertura,
            )}
          </strong>
        </div>

        <div>
          <span className="block text-muted-foreground">
            Tipo Sanguíneo
          </span>

          <strong className="text-sm text-foreground">
            {prontuario.tipoSanguineo || "-"}
          </strong>
        </div>
      </div>

      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={onToggle}
        className="mt-3.5 w-full"
      >
        {aberto ? (
          <EyeOff className="size-4" />
        ) : (
          <Eye className="size-4" />
        )}

        {aberto
          ? "Ocultar detalhes"
          : "Visualizar detalhes"}
      </Button>

      {aberto && (
        <div className="mt-3">
          <RecordDetails prontuario={prontuario} />
        </div>
      )}
    </article>
  );
}

// ==========================================================
// LINHA DA TABELA DESKTOP
// ==========================================================

function RecordRow({
  prontuario,
  aberto,
  onToggle,
}: {
  prontuario: Prontuario;
  aberto: boolean;
  onToggle: () => void;
}) {
  const { pessoa } = prontuario.paciente;
  const ultimo = prontuario.atendimentos[0];

  const comAtendimentos = prontuario.atendimentos.length > 0;

  return (
    <Fragment>
      <TableRow>
        <TableCell>
          <div className="flex items-center gap-3">
            <Avatar
              fallback={pessoa.nome.charAt(0).toUpperCase()}
            />

            <div>
              <p className="font-semibold text-foreground">
                {pessoa.nome}
              </p>

              <p className="text-xs text-muted-foreground">
                {pessoa.email || `CPF: ${pessoa.cpf}`}
              </p>
            </div>
          </div>
        </TableCell>

        <TableCell className="whitespace-nowrap">
          {prontuario.numeroProntuario}
        </TableCell>

        <TableCell className="whitespace-nowrap">
          {formatarData(
            ultimo
              ? ultimo.dataAtendimento
              : prontuario.dataAbertura,
          )}
        </TableCell>

        <TableCell className="whitespace-nowrap">
          {prontuario.tipoSanguineo || "-"}
        </TableCell>

        <TableCell>
          <Badge variant={comAtendimentos ? "success" : "warning"}>
            {comAtendimentos
              ? `${prontuario.atendimentos.length} ${
                  prontuario.atendimentos.length === 1
                    ? "atendimento"
                    : "atendimentos"
                }`
              : "Sem atendimentos"}
          </Badge>
        </TableCell>

        <TableCell className="text-right">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onToggle}
          >
            {aberto ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}

            {aberto ? "Ocultar" : "Visualizar"}
          </Button>
        </TableCell>
      </TableRow>

      {aberto && (
        <TableRow className="hover:bg-transparent">
          <TableCell
            colSpan={6}
            className="pt-0 pb-4"
          >
            <RecordDetails prontuario={prontuario} />
          </TableCell>
        </TableRow>
      )}
    </Fragment>
  );
}
