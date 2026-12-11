import type { FastifyInstance } from "fastify";
import { TipoUsuario } from "../generated/prisma/client.ts";
import { prisma } from "../lib/prisma.ts";
import {
  setupCrudRoutes,
  trimmedStringFieldConfig,
  requireRole,
} from "./common.ts";

const linhaAtuacaoSelect = {
  id: true,
  nucleoId: true,
  nome: true,
  descricao: true,
  publicoFoco: true,
  // TODO: acoes
};

export async function linhasAtuacaoRoutes(app: FastifyInstance) {
  setupCrudRoutes({
    app,
    path: "/linhas-atuacao",
    model: prisma.linhaAtuacao,
    select: linhaAtuacaoSelect,

    preHandler: {
      write: [requireRole(TipoUsuario.PROFESSOR)],
    },

    fields: {
      id: { type: "number" },
      nucleoId: { type: "number" },
      nome: trimmedStringFieldConfig,
      descricao: trimmedStringFieldConfig,
      publicoFoco: trimmedStringFieldConfig,
    },

    messages: {
      notFound: "Linha de atuacao nao encontrada.",
      foreignKey: "Nucleo informado nao existe.",
      hasRelations: "Nucleo possui registros vinculados.",
    },
  });
}