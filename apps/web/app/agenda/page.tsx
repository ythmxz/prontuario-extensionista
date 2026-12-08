"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Plus,
  User,
} from "lucide-react";
import { API_URL } from "../common";
import { AppShell, PageHeader, StatCard } from "@/components/AppShell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Atendimento = {
  id: number;
  dataAtendimento: string;
  tipoAtendimento: string;
  motivoConsulta: string;
  prontuario: {
    participante: {
      pessoa: { nome: string };
    };
  };
};

const TIPOS: Record<string, string> = {
  CONSULTA: "Consulta",
  TRIAGEM: "Triagem",
  ORIENTACAO: "Orientação",
  ACOMPANHAMENTO: "Acompanhamento",
  OUTRO: "Outro",
};

const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function mesmoDia(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatarHora(data: Date) {
  return data.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Agenda() {
  const [atendimentos, setAtendimentos] = useState<Atendimento[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");
  const [agora, setAgora] = useState(() => new Date());

  useEffect(() => {
    async function carregar() {
      try {
        const response = await fetch(`${API_URL}/atendimentos`, {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error(
            `Erro ao carregar atendimentos: ${response.status} ${response.statusText}`
          );
        }

        const data = await response.json();
        setAtendimentos(Array.isArray(data) ? data : []);
        setAgora(new Date());
      } catch (error) {
        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os atendimentos."
        );
      } finally {
        setLoading(false);
      }
    }

    carregar();
  }, []);

  const atendimentosHoje = useMemo(() => {
    return atendimentos
      .filter((a) => mesmoDia(new Date(a.dataAtendimento), agora))
      .sort(
        (a, b) =>
          new Date(a.dataAtendimento).getTime() -
          new Date(b.dataAtendimento).getTime()
      );
  }, [atendimentos, agora]);

  const pendentesHoje = atendimentosHoje.filter(
    (a) => new Date(a.dataAtendimento) > agora
  ).length;

  const diasComAtendimento = useMemo(() => {
    const dias = new Set<number>();
    atendimentos.forEach((a) => {
      const data = new Date(a.dataAtendimento);
      if (
        data.getFullYear() === agora.getFullYear() &&
        data.getMonth() === agora.getMonth()
      ) {
        dias.add(data.getDate());
      }
    });
    return dias;
  }, [atendimentos, agora]);

  const diasDoMes = new Date(
    agora.getFullYear(),
    agora.getMonth() + 1,
    0
  ).getDate();
  const deslocamento =
    (new Date(agora.getFullYear(), agora.getMonth(), 1).getDay() + 6) % 7;

  const calendario: (string | number | null)[] = [
    "S",
    "T",
    "Q",
    "Q",
    "S",
    "S",
    "D",
    ...Array.from({ length: deslocamento }, () => null),
    ...Array.from({ length: diasDoMes }, (_, i) => i + 1),
  ];

  return (
    <AppShell>
      <PageHeader
        title="Agenda"
        description="Organize os atendimentos e horários"
        action={
          <Button asChild>
            <Link href="/agenda/novo">
              <Plus className="size-4" />
              Novo Atendimento
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:max-w-xl app-section-gap">
        <StatCard
          title="Atendimentos Hoje"
          value={loading ? "-" : atendimentosHoje.length}
          icon={<CalendarDays className="size-5" />}
        />
        <StatCard
          title="Pendentes"
          value={loading ? "-" : pendentesHoje}
          icon={<Clock3 className="size-5" />}
        />
      </div>

      {erro && (
        <Alert variant="destructive">
          <AlertTitle>Erro ao carregar atendimentos</AlertTitle>
          <AlertDescription>{erro}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 app-section-gap">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Atendimentos de Hoje</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">
                Carregando atendimentos...
              </p>
            ) : atendimentosHoje.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum atendimento agendado para hoje.
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-border">
                {atendimentosHoje.map((atendimento) => {
                  const data = new Date(atendimento.dataAtendimento);
                  const realizado = data <= agora;

                  return (
                    <div
                      key={atendimento.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        <div className="shrink-0 rounded-xl bg-secondary px-3 py-2 text-center text-sm font-semibold text-primary min-w-18">
                          {formatarHora(data)}
                        </div>

                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar fallback={<User className="size-4" />} />
                          <div className="min-w-0">
                            <p className="break-words font-semibold text-foreground">
                              {atendimento.prontuario.participante.pessoa.nome}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {TIPOS[atendimento.tipoAtendimento] ??
                                atendimento.tipoAtendimento}
                            </p>
                          </div>
                        </div>
                      </div>

                      <Badge variant={realizado ? "success" : "warning"}>
                        {realizado && <CheckCircle2 className="size-3.5" />}
                        {realizado ? "Realizado" : "Pendente"}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {MESES[agora.getMonth()]} {agora.getFullYear()}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1 text-center sm:gap-1.5">
              {calendario.map((item, index) => {
                const hoje = item === agora.getDate();
                const temAtendimento =
                  typeof item === "number" && diasComAtendimento.has(item);
                const isHeader = typeof item === "string";

                return (
                  <div
                    key={index}
                    className={cn(
                      "relative rounded-xl py-2 text-xs sm:text-sm",
                      isHeader && "font-semibold text-muted-foreground",
                      typeof item === "number" &&
                        !hoje &&
                        "font-medium text-foreground",
                      hoje && "bg-primary font-bold text-primary-foreground"
                    )}
                  >
                    {item}
                    {temAtendimento && (
                      <span
                        className={cn(
                          "absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full",
                          hoje ? "bg-white" : "bg-primary"
                        )}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
