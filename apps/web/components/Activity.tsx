"use client";

import { UserPlus, FileText, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const items = [
  {
    icon: <UserPlus className="size-4" />,
    title: "Novo paciente cadastrado",
    subtitle: "Maria Oliveira",
    time: "Há 10 min",
  },
  {
    icon: <FileText className="size-4" />,
    title: "Prontuário atualizado",
    subtitle: "João Santos",
    time: "Há 25 min",
  },
  {
    icon: <Calendar className="size-4" />,
    title: "Agendamento realizado",
    subtitle: "Para amanhã, 10:00",
    time: "Há 1h",
  },
];

export default function Activity() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Atividades Recentes</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {items.map((item) => (
          <div
            key={item.title}
            className="flex items-center justify-between gap-3 rounded-xl bg-muted/50 p-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                {item.icon}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {item.title}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {item.subtitle}
                </p>
              </div>
            </div>
            <span className="shrink-0 text-xs text-muted-foreground">
              {item.time}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
