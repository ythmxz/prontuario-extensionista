import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.ts";
import { setupCrudRoutes, trimmedStringFieldConfig } from "./common.ts";

const pacienteSelect = {
  id: true,
  pessoaId: true,
  escolaridade: true,
  nomeResponsavel: true,
  telResponsavel: true,
  observacoes: true
  // TODO: como acessar "linhas de atuação"?
};

export async function pacientesRoutes(app: FastifyInstance) {
  setupCrudRoutes({
    app,
    path: "/pacientes",
    model: prisma.paciente,
    select: pacienteSelect,

    fields: {
      id: { type: "number" },
      pessoaId: { type: "number" },
      escolaridade: trimmedStringFieldConfig,
      nomeResponsavel: trimmedStringFieldConfig,
      telResponsavel: trimmedStringFieldConfig,
      observacoes: trimmedStringFieldConfig,
    },

    messages: {
      notFound: "Paciente nao encontrado.",
      foreignKey: "Pessoa informado nao existe.",
      hasRelations: "Pessoa possui registros vinculados.",
    },
  });
}
