"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import Sidebar from "@/components/Sidebar";
import ProtectedArea from "@/components/ProtectedArea";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useCurrentUser } from "@/app/common";

export function AppShell({
  children,
  protectedRoute = true,
  className,
}: {
  children: ReactNode;
  protectedRoute?: boolean;
  className?: string;
}) {
  const { user, role } = useCurrentUser();

  const usuarioAtual = user as
    | {
        email?: string;
        pessoa?: {
          nome?: string | null;
        } | null;
      }
    | null;

  const nomeUsuario =
    usuarioAtual?.pessoa?.nome?.trim() ||
    usuarioAtual?.email ||
    "Usuário";

  const perfilUsuario =
    role === "GERENTE"
      ? "Gerente"
      : role === "PROFESSOR"
        ? "Professor"
        : role === "MONITOR"
          ? "Monitor"
          : "Perfil não identificado";

  const content = (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <Sidebar />

      <main
        className={cn(
          "flex-1 min-w-0 w-full pt-19 lg:pt-0 lg:ml-66",
          className,
        )}
      >
        <div className="mx-auto w-full max-w-7xl app-main-padding app-section-stack">
          {user && (
            <div className="flex flex-col gap-1 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-medium text-foreground">
                {nomeUsuario}
              </p>

              <p className="text-xs text-muted-foreground">
                Perfil: {perfilUsuario}
              </p>
            </div>
          )}

          {children}
        </div>
      </main>
    </div>
  );

  if (!protectedRoute) {
    return content;
  }

  return <ProtectedArea>{content}</ProtectedArea>;
}

export function PageHeader({
  title,
  description,
  backHref,
  backLabel,
  action,
}: {
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      {backHref && (
        <div>
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="size-4" />
            {backLabel || "Voltar"}
          </Link>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl">
            {title}
          </h1>

          {description && (
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">
              {description}
            </p>
          )}
        </div>

        {action && (
          <div className="flex shrink-0 items-center gap-2 sm:w-auto [&>*]:w-full sm:[&>*]:w-auto">
            {action}
          </div>
        )}
      </div>
    </div>
  );
}

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  accentColor,
}: {
  title: ReactNode;
  value: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  accentColor?: string;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col justify-between gap-2">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-medium text-muted-foreground">
            {title}
          </p>

          {icon && (
            <div
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary"
              style={accentColor ? { color: accentColor } : undefined}
            >
              {icon}
            </div>
          )}
        </div>

        <p className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {value}
        </p>

        {subtitle && (
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {subtitle}
          </span>
        )}

        {accentColor && (
          <div
            className="mt-1 h-1 w-full rounded-full"
            style={{ backgroundColor: accentColor }}
          />
        )}
      </CardContent>
    </Card>
  );
}