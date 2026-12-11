import type { FastifyInstance } from "fastify";
import {
  TipoDocumento,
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

export async function documentosAcaoRoutes(
  app: FastifyInstance,
) {
  setupCrudRoutes({
    app,
    path: "/documentos-acao",
    model: prisma.documentoAcao,

    select: {
      id: true,
      acaoId: true,
      tipo: true,
      titulo: true,
      arquivoUrl: true,
      dataUpload: true,
    },

    fields: {
      id: {
        type: "number",
        optional: true,
        process: positiveInteger,
      },

      acaoId: {
        type: "number",
        process: positiveInteger,
      },

      tipo: stringEnum(TipoDocumento),

      titulo: trimmedStringFieldConfig,

      arquivoUrl: trimmedStringFieldConfig,
    },

    /*
     * Qualquer usuário autenticado pode consultar documentos.
     * Apenas PROFESSOR e GERENTE podem criar, editar ou excluir.
     */
    preHandler: {
      write: [requireRole(TipoUsuario.PROFESSOR)],
    },

    messages: {
      notFound: "Documento não encontrado.",

      invalidId: "ID do documento inválido.",

      foreignKey:
        "A ação extensionista informada não existe.",
    },
  });
}