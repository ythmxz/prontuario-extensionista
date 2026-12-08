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
  // COORDENADORES DA AÇÃO
  // ==========================================================

  setupCrudRoutes({
    app,
    path: "/coordenadores-acao",
    model: prisma.coordenadorAcao,

    select: {
      id: true,
      userId: true,
      acaoId: true,
    },

    fields: {
      id: {
        type: "number",
        optional: true,
      },
      userId: trimmedStringFieldConfig,
      acaoId: {
        type: "number",
      },
    },

    messages: {
      notFound: "Coordenador da ação não encontrado.",
      foreignKey: "Usuário ou Ação não existe.",
    },
  });

  // ==========================================================
  // AUTORES DA AÇÃO
  // ==========================================================

  setupCrudRoutes({
    app,
    path: "/autores-acao",
    model: prisma.autorAcao,

    select: {
      id: true,
      userId: true,
      acaoId: true,
    },

    fields: {
      id: {
        type: "number",
        optional: true,
      },
      userId: trimmedStringFieldConfig,
      acaoId: {
        type: "number",
      },
    },

    messages: {
      notFound: "Autor da ação não encontrado.",
      foreignKey: "Usuário ou Ação não existe.",
    },
  });

  // ==========================================================
  // MEMBROS DA AÇÃO
  // ==========================================================

  setupCrudRoutes({
    app,
    path: "/membros-acao",
    model: prisma.membroAcao,

    select: {
      id: true,
      userId: true,
      acaoId: true,
    },

    fields: {
      id: {
        type: "number",
        optional: true,
      },
      userId: trimmedStringFieldConfig,
      acaoId: {
        type: "number",
      },
    },

    messages: {
      notFound: "Membro da ação não encontrado.",
      foreignKey: "Usuário ou Ação não existe.",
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
