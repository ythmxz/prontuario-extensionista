import type { FastifyInstance } from "fastify";
import { TipoUsuario } from "../generated/prisma/client.ts";
import { TipoLocal } from "../generated/prisma/enums.ts";
import { prisma } from "../lib/prisma.ts";
import {
  setupCrudRoutes,
  trimmedStringFieldConfig,
  stringEnum,
  requireRole,
} from "./common.ts";

const localAcaoSelect = {
  id: true,
  nome: true,
  tipo: true,
  endereco: true,
  municipio: true,
  // TODO: acoes extensionistas
};

export async function locaisAcaoRoutes(app: FastifyInstance) {
  setupCrudRoutes({
    app,
    path: "/locais-acao",
    model: prisma.localAcao,
    select: localAcaoSelect,

    preHandler: {
      write: [requireRole(TipoUsuario.PROFESSOR)],
    },

    fields: {
      id: { type: "number" },
      nome: trimmedStringFieldConfig,
      tipo: stringEnum(TipoLocal),
      endereco: trimmedStringFieldConfig,
      municipio: trimmedStringFieldConfig,
    },

    messages: {
      notFound: "Local de acao nao encontrado.",
      hasRelations: "Local de acao possui registros vinculados.",
    },
  });
}