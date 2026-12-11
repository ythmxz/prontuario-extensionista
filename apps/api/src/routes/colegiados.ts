import type { FastifyInstance } from "fastify";
import { TipoUsuario } from "../generated/prisma/client.ts";
import { prisma } from "../lib/prisma.ts";
import {
  setupCrudRoutes,
  trimmedStringFieldConfig,
  requireRole,
} from "./common.ts";

const colegiadoSelect = {
  id: true,
  nome: true,
  departamentoId: true,
};

export async function colegiadosRoutes(app: FastifyInstance) {
  setupCrudRoutes({
    app,
    path: "/colegiados",
    model: prisma.colegiado,
    select: colegiadoSelect,

    preHandler: {
      write: [requireRole(TipoUsuario.PROFESSOR)],
    },

    fields: {
      id: {
        type: "number",
        optional: true,
      },
      nome: trimmedStringFieldConfig,
      departamentoId: {
        type: "number",
      },
    },

    messages: {
      notFound: "Colegiado nao encontrado.",
      foreignKey: "Departamento informado nao existe.",
      hasRelations: "Colegiado possui registros vinculados.",
    },
  });
}