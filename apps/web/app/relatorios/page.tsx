"use client";

import {
  TrendingUp,
  Users,
  ClipboardList,
  HeartHandshake,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

import { AppShell, PageHeader, StatCard } from "@/components/AppShell";
import { useAppearance } from "@/components/AppearanceProvider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const data = [
  { name: "Jan", value: 40 },
  { name: "Fev", value: 55 },
  { name: "Mar", value: 48 },
  { name: "Abr", value: 70 },
  { name: "Mai", value: 82 },
  { name: "Jun", value: 95 },
];

const resumoRows = [
  {
    month: "Janeiro",
    consultas: "124",
    pacientes: "98",
    impacto: "84 famílias",
  },
  {
    month: "Fevereiro",
    consultas: "156",
    pacientes: "112",
    impacto: "102 famílias",
  },
  {
    month: "Março",
    consultas: "210",
    pacientes: "145",
    impacto: "128 famílias",
  },
];

export default function Relatorios() {
  const { settings } = useAppearance();
  const isDark = settings.darkMode;

  return (
    <AppShell>
      <PageHeader
        title="Relatórios"
        description="Visualização do impacto e atendimentos realizados"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 app-section-gap">
        <StatCard
          title="Atendimentos"
          value="1.245"
          subtitle="+12%"
          icon={<ClipboardList className="size-5" />}
        />

        <StatCard
          title="Pessoas Atendidas"
          value="845"
          subtitle="+8%"
          icon={<Users className="size-5" />}
        />

        <StatCard
          title="Famílias Acompanhadas"
          value="312"
          subtitle="+16%"
          icon={<HeartHandshake className="size-5" />}
        />

        <StatCard
          title="Impacto Comunitário"
          value="+23%"
          subtitle="Este mês"
          icon={<TrendingUp className="size-5" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 app-section-gap">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Participação da Comunidade</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? "#1f2937" : "#e2e8f0"}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    stroke={isDark ? "#94a3b8" : "#64748b"}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    width={32}
                    stroke={isDark ? "#94a3b8" : "#64748b"}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? "#111827" : "#ffffff",
                      borderColor: isDark ? "#334155" : "#e2e8f0",
                      borderRadius: "12px",
                      color: isDark ? "#f8fafc" : "#0f172a",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#2563eb"
                    fill={isDark ? "#1d4ed8" : "#bfdbfe"}
                    fillOpacity={isDark ? 0.35 : 0.7}
                    strokeWidth={3}
                    isAnimationActive={settings.animations}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Indicadores</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <PerformanceItem title="Atendimentos" value="82%" color="#2563eb" />
            <PerformanceItem title="Retornos" value="64%" color="#16a34a" />
            <PerformanceItem title="Participação" value="78%" color="#9333ea" />
            <PerformanceItem
              title="Acompanhamentos"
              value="74%"
              color="#ea580c"
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Resumo Comunitário</CardTitle>
        </CardHeader>
        <CardContent>
          <Table className="min-w-[520px]">
            <TableHeader>
              <TableRow>
                <TableHead>Mês</TableHead>
                <TableHead>Atendimentos</TableHead>
                <TableHead>Pessoas</TableHead>
                <TableHead>Famílias Acompanhadas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {resumoRows.map((row) => (
                <TableRow key={row.month}>
                  <TableCell className="font-medium whitespace-nowrap">
                    {row.month}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {row.consultas}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {row.pacientes}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {row.impacto}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
}

function PerformanceItem({
  title,
  value,
  color,
}: {
  title: string;
  value: string;
  color: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-foreground">{title}</span>
        <strong className="font-semibold text-foreground">{value}</strong>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: value, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
