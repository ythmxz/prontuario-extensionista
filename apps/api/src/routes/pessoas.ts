import type { FastifyInstance } from "fastify";
import { TipoUsuario } from "../generated/prisma/client.ts";
import { prisma } from "../lib/prisma.ts";
import {
  setupCrudRoutes,
  trimmedStringFieldConfig,
  requireRole,
} from "./common.ts";

const pessoaSelect = {
  id: true,
  cursoId: true,
  departamentoId: true,
  cpf: true,
  nome: true,
  dataNascimento: true,
  sexo: true,
  telefone: true,
  email: true,
  endereco: true,
  municipio: true,
  uf: true,
  matricula: true,
  periodoAtual: true,
  dataIngresso: true,
  vinculo: true,
};

export async function pessoasRoutes(app: FastifyInstance) {
  setupCrudRoutes({
    app,
    path: "/pessoas",
    model: prisma.pessoa,
    select: pessoaSelect,

    preHandler: {
      write: [requireRole(TipoUsuario.PROFESSOR)],
    },

    fields: {
      id: {
        type: "number",
        optional: true,
      },

      cpf: trimmedStringFieldConfig,

      nome: trimmedStringFieldConfig,

      dataNascimento: {
        type: "string",
        process: (value) => new Date(String(value)),
      },

      sexo: {
        type: "string",
      },

      telefone: {
        ...trimmedStringFieldConfig,
        optional: true,
      },

      email: {
        ...trimmedStringFieldConfig,
        optional: true,
      },

      endereco: {
        ...trimmedStringFieldConfig,
        optional: true,
      },

      municipio: {
        ...trimmedStringFieldConfig,
        optional: true,
      },

      uf: {
        ...trimmedStringFieldConfig,
        optional: true,
      },

      cursoId: {
        type: "number",
        optional: true,
      },

      departamentoId: {
        type: "number",
        optional: true,
      },

      matricula: {
        ...trimmedStringFieldConfig,
        optional: true,
      },

      periodoAtual: {
        type: "number",
        optional: true,
      },

      dataIngresso: {
        type: "string",
        optional: true,
        process: (value) => {
          const date = new Date(String(value));
          return Number.isNaN(date.getTime()) ? undefined : date;
        },
      },

      vinculo: {
        ...trimmedStringFieldConfig,
        optional: true,
      },
    },

    messages: {
      notFound: "Pessoa nao encontrada.",
      foreignKey: "Dados relacionados informados nao existem.",
      hasRelations: "Pessoa possui registros vinculados.",
    },
  });
}