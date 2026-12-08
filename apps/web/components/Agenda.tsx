"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Agenda() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Agenda do Dia</CardTitle>
        <p className="text-xs text-muted-foreground">24 de Maio, 2024</p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>08:00 - Maria Oliveira</span>
          <Badge variant="default">Consulta</Badge>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>10:00 - João Santos</span>
          <Badge variant="success">Retorno</Badge>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>14:00 - Ana Costa</span>
          <Badge variant="default">Consulta</Badge>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>16:00 - Carlos Lima</span>
          <Badge variant="orange">Avaliação</Badge>
        </div>

        <Link
          href="/agenda"
          className="mt-1 inline-block text-sm font-semibold text-primary hover:underline"
        >
          Ver agenda completa
        </Link>
      </CardContent>
    </Card>
  );
}
