import { FastifyInstance } from "fastify";
import { prisma } from "../lib/prisma.ts";
import {
  setupCrudRoutes,
  trimmedStringFieldConfig,
} from "./common.ts";

export async function associacoesAcaoRoutes(
  app: FastifyInstance
) {
  const parseDate = (value: unknown) => {
    const date = new Date(String(value));
    return Number.isNaN(date.getTime()) ? undefined : date;
  };
  // ==========================================================
  // EQUIPE DA AÇÃO
  // ==========================================================

  setupCrudRoutes({
    app,
    path: "/equipe-acoes",
    model: prisma.equipeAcao,

    select: {
      id: true,
      membroId: true,
      acaoId: true,
      papel: true,
      dataEntrada: true,
      dataSaida: true,
      horasDedicadas: true,
    },

    fields: {
      id: {
        type: "number",
        optional: true,
      },
      membroId: {
        type: "number",
      },
      acaoId: {
        type: "number",
      },
      papel: trimmedStringFieldConfig,
      dataEntrada: {
        type: "string",
        process: parseDate,
      },
      dataSaida: {
        type: "string",
        optional: true,
        process: parseDate,
      },
      horasDedicadas: {
        type: "number",
        optional: true,
      },
    },

    messages: {
      notFound: "Registro de equipe não encontrado.",
      foreignKey: "Membro ou Ação não existe.",
    },
  });

  // ==========================================================
  // PARTICIPAÇÃO NA AÇÃO
  // ==========================================================

  setupCrudRoutes({
    app,
    path: "/participacoes-acao",
    model: prisma.participacaoAcao,

    select: {
      id: true,
      pacienteId: true,
      acaoId: true,
      dataParticipacao: true,
      frequencia: true,
      observacoes: true,
    },

    fields: {
      // Gerado automaticamente
      id: {
        type: "number",
        optional: true,
      },

      // Obrigatórios
      pacienteId: {
        type: "number",
      },

      acaoId: {
        type: "number",
      },

      dataParticipacao: {
        type: "string",
        process: parseDate,
      },

      frequencia: {
        type: "string",
      },

      // Opcional
      observacoes: {
        ...trimmedStringFieldConfig,
        optional: true,
      },
    },

    messages: {
      notFound:
        "Participação não encontrada.",

      foreignKey:
        "Paciente ou Ação não existe.",
    },
  });
}
