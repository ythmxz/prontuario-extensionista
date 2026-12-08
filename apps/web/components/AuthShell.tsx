"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";

export function AuthShell({
  heading,
  subtitle,
  cardTitle,
  children,
}: {
  heading: string;
  subtitle: string;
  cardTitle: string;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-screen w-full flex-col overflow-x-hidden bg-[#081d3d] bg-[url('/img/fundo.png')] bg-cover bg-center lg:flex-row lg:bg-none lg:bg-background">
      {/* Painel Institucional Esquerdo */}
      <section className="relative flex w-full flex-col justify-between overflow-hidden px-5 pt-6 pb-5 text-white sm:px-8 lg:min-h-screen lg:w-[53%] lg:bg-[url('/img/fundo.png')] lg:bg-cover lg:bg-left lg:px-11 lg:py-9">
        <header className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 pr-24 sm:pr-32 lg:pr-44">
            <div className="flex size-10 shrink-0 items-center justify-center sm:size-12">
              <Image
                width={48}
                height={48}
                src="/img/c.png"
                alt="Coração NJBV"
                className="size-full object-contain"
              />
            </div>

            <div className="min-w-0">
              <span className="block text-[11px] font-semibold tracking-wider text-blue-200">
                NJBV
              </span>
              <h1 className="text-lg font-bold leading-tight sm:text-2xl">
                Prontuário Extensionista
              </h1>
              <p className="text-xs text-white/85 sm:text-sm">
                Núcleo Jovem Bom de Vida
              </p>
            </div>
          </div>

          <div className="pointer-events-none absolute -top-2 -right-3 flex items-center lg:top-0 lg:-right-2">
            <Image
              width={83}
              height={83}
              src="/img/uesc.png"
              alt="UESC"
              className="size-10 object-contain sm:size-14 lg:size-20 lg:-mt-4"
            />
            <Image
              width={77}
              height={167}
              src="/img/njbv.png"
              alt="NJBV"
              className="-ml-4 size-16 object-contain sm:-ml-6 sm:size-24 lg:-ml-10 lg:size-36"
            />
          </div>
        </header>

        <div className="mt-10 max-w-md sm:mt-14 lg:mt-0">
          <h2 className="text-2xl font-bold leading-tight sm:text-4xl lg:text-[42px]">
            {heading}
          </h2>
          <div className="my-4 h-1 w-12 rounded-full bg-blue-500 sm:my-5" />
          <p className="text-sm leading-relaxed text-white/90 sm:text-lg">
            {subtitle}
          </p>
        </div>

        <footer className="hidden items-center gap-2 text-sm text-white/90 lg:flex">
          <Image
            width={20}
            height={20}
            src="/img/instagram.png"
            alt="Instagram"
            className="size-5 object-contain"
          />
          <span>@njbv.oficial</span>
        </footer>
      </section>

      {/* Painel do Formulário */}
      <section className="flex flex-1 items-center justify-center px-4 pt-3 pb-8 sm:px-6 lg:min-h-screen lg:w-[47%] lg:bg-background lg:p-8">
        <Card className="w-full max-w-[430px] rounded-2xl border-border/80 bg-card shadow-xl">
          <CardContent className="flex flex-col items-center px-6 py-8 sm:px-10 sm:py-11">
            <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-secondary/70 p-2 dark:bg-secondary">
              <Image
                width={48}
                height={48}
                src="/img/user.png"
                alt="Usuário"
                className="size-full object-contain"
              />
            </div>

            <h2 className="mb-6 text-center text-2xl font-bold tracking-tight text-foreground sm:text-[26px]">
              {cardTitle}
            </h2>

            <div className="w-full">{children}</div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
