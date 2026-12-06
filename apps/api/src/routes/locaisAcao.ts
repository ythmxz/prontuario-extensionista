import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.ts";
import { setupCrudRoutes, FieldConfig, trimmedStringFieldConfig, stringEnum } from "./common.ts";
import { TipoLocal } from "../generated/prisma/enums.ts";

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
