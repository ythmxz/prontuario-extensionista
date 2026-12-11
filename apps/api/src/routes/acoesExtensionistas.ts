import type { FastifyInstance } from "fastify";
import {
  ModalidadeAcao,
  StatusAcao,
  TipoUsuario,
} from "../generated/prisma/client.ts";
import { prisma } from "../lib/prisma.ts";
import {
  requireRole,
  setupCrudRoutes,
  stringEnum,
  trimmedStringFieldConfig,
} from "./common.ts";

/**
 * Valida uma data no formato YYYY-MM-DD e a converte
 * para Date, formato esperado pelo Prisma.
 */
function parseDateOnly(value: unknown): Date | undefined {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return undefined;
  }

  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(
    Date.UTC(year, month - 1, day),
  );

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return undefined;
  }

  return date;
}

/**
 * Valida IDs inteiros positivos.
 */
function positiveInteger(value: unknown): number | undefined {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value <= 0
  ) {
    return undefined;
  }

  return value;
}

/**
 * Valida a carga horária.
 * O banco aceita Decimal(5, 1).
 */
function validCargaHoraria(value: unknown): number | undefined {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value <= 0 ||
    value > 9999.9
  ) {
    return undefined;
  }

  return value;
}

export async function acoesExtensionistasRoutes(
  app: FastifyInstance,
) {
  setupCrudRoutes({
    app,
    path: "/acoes-extensionistas",
    model: prisma.acaoExtensionista,

    select: {
      id: true,
      titulo: true,
      descricao: true,
      dataInicio: true,
      dataFim: true,
      cargaHoraria: true,
      modalidade: true,
      publicoAlvo: true,
      status: true,
      linhaAtuacaoId: true,
      tipoAcaoId: true,
      localId: true,
    },

    fields: {
      id: {
        type: "number",
        optional: true,
        process: positiveInteger,
      },

      linhaAtuacaoId: {
        type: "number",
        optional: true,
        nullable: true,
        process: positiveInteger,
      },

      tipoAcaoId: {
        type: "number",
        process: positiveInteger,
      },

      localId: {
        type: "number",
        process: positiveInteger,
      },

      titulo: trimmedStringFieldConfig,

      descricao: trimmedStringFieldConfig,

      dataInicio: {
        type: "string",
        process: parseDateOnly,
      },

      dataFim: {
        type: "string",
        optional: true,
        nullable: true,
        process: parseDateOnly,
      },

      cargaHoraria: {
        type: "number",
        process: validCargaHoraria,
      },

      modalidade: stringEnum(ModalidadeAcao),

      publicoAlvo: trimmedStringFieldConfig,

      status: {
        ...stringEnum(StatusAcao),
        optional: true,
      },
    },

    /*
     * O setupCrudRoutes exige JWT nas leituras.
     * requireRole também exige autenticação nas escritas.
     */
    preHandler: {
      write: [requireRole(TipoUsuario.PROFESSOR)],
    },

    messages: {
      notFound: "Ação extensionista não encontrada.",
      invalidId: "ID da ação extensionista inválido.",
      foreignKey:
        "Linha de Atuação, Tipo de Ação ou Local não existe.",
    },
  });
}