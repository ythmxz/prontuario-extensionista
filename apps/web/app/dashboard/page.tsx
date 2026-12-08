"use client";

import {
  Users,
  ClipboardList,
  HeartHandshake,
  FileText,
  UserPlus,
  FileCheck2,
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

const data = [
  { name: "Sex", value: 15 },
  { name: "Sáb", value: 22 },
  { name: "Dom", value: 10 },
  { name: "Seg", value: 25 },
  { name: "Ter", value: 12 },
  { name: "Qua", value: 20 },
  { name: "Qui", value: 30 },
];

export default function Dashboard() {
  const { settings } = useAppearance();
  const isDark = settings.darkMode;

  return (
    <AppShell>
      <PageHeader
        title="Núcleo Jovem Bom de Vida"
        description="Painel de acompanhamento da comunidade"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 app-section-gap">
        <StatCard
          title="Pessoas Atendidas"
          value="1.246"
          subtitle="+12 este mês"
          accentColor="#2563eb"
          icon={<Users className="size-5" />}
        />

        <StatCard
          title="Atendimentos Hoje"
          value="18"
          subtitle="+3 hoje"
          accentColor="#16a34a"
          icon={<ClipboardList className="size-5" />}
        />

        <StatCard
          title="Ações Comunitárias"
          value="32"
          subtitle="+8 este mês"
          accentColor="#9333ea"
          icon={<HeartHandshake className="size-5" />}
        />

        <StatCard
          title="Prontuários"
          value="104"
          subtitle="+15 este mês"
          accentColor="#ea580c"
          icon={<FileText className="size-5" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 app-section-gap">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Atendimentos nos últimos 7 dias</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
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
            <CardTitle>Atividades Recentes</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
              <div className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                <UserPlus className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">
                  Novo atendimento cadastrado
                </p>
                <p className="text-xs text-muted-foreground">Recente</p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-3">
              <div className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                <FileCheck2 className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">
                  Prontuário atualizado
                </p>
                <p className="text-xs text-muted-foreground">Recente</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
