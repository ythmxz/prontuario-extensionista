import type { FastifyInstance } from "fastify";
import {
  FrequenciaParticipacao,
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

export async function associacoesAcaoRoutes(
  app: FastifyInstance,
) {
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
        process: positiveInteger,
      },

      userId: trimmedStringFieldConfig,

      acaoId: {
        type: "number",
        process: positiveInteger,
      },
    },

    /*
     * Somente GERENTE pode alterar os vínculos
     * de coordenação das ações.
     */
    preHandler: {
      write: [requireRole(TipoUsuario.GERENTE)],
    },

    messages: {
      notFound: "Coordenador da ação não encontrado.",
      invalidId: "ID do coordenador inválido.",
      foreignKey: "Usuário ou ação não existe.",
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
        process: positiveInteger,
      },

      userId: trimmedStringFieldConfig,

      acaoId: {
        type: "number",
        process: positiveInteger,
      },
    },

    /*
     * Somente GERENTE pode alterar os vínculos
     * de autoria das ações.
     */
    preHandler: {
      write: [requireRole(TipoUsuario.GERENTE)],
    },

    messages: {
      notFound: "Autor da ação não encontrado.",
      invalidId: "ID do autor inválido.",
      foreignKey: "Usuário ou ação não existe.",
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
        process: positiveInteger,
      },

      userId: trimmedStringFieldConfig,

      acaoId: {
        type: "number",
        process: positiveInteger,
      },
    },

    /*
     * Somente GERENTE pode alterar os membros das ações
     * até implementarmos regras de gerenciamento por coordenador.
     */
    preHandler: {
      write: [requireRole(TipoUsuario.GERENTE)],
    },

    messages: {
      notFound: "Membro da ação não encontrado.",
      invalidId: "ID do membro inválido.",
      foreignKey: "Usuário ou ação não existe.",
    },
  });

  // ==========================================================
  // PARTICIPAÇÃO DO PACIENTE NA AÇÃO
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
      id: {
        type: "number",
        optional: true,
        process: positiveInteger,
      },

      pacienteId: {
        type: "number",
        process: positiveInteger,
      },

      acaoId: {
        type: "number",
        process: positiveInteger,
      },

      dataParticipacao: {
        type: "string",
        process: parseDateOnly,
      },

      /*
       * O banco utiliza PRESENTE como valor padrão.
       */
      frequencia: {
        ...stringEnum(FrequenciaParticipacao),
        optional: true,
      },

      /*
       * Campo opcional que também pode ser apagado
       * por meio do envio explícito de null.
       */
      observacoes: {
        ...trimmedStringFieldConfig,
        optional: true,
        nullable: true,
      },
    },

    /*
     * Somente PROFESSOR e GERENTE podem consultar
     * ou modificar participações de pacientes.
     */
    preHandler: {
      read: [requireRole(TipoUsuario.PROFESSOR)],
      write: [requireRole(TipoUsuario.PROFESSOR)],
    },

    messages: {
      notFound: "Participação não encontrada.",
      invalidId: "ID da participação inválido.",
      foreignKey: "Paciente ou ação não existe.",
      hasRelations: "A participação possui registros vinculados.",
    },
  });
}