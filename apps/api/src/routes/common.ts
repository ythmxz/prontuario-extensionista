import type {
  FastifyInstance,
  FastifyReply,
  FastifyRequest,
} from "fastify";

import {
  Prisma,
  type TipoUsuario,
} from "../generated/prisma/client.ts";

// ==========================================================
// TIPOS E CONFIGURAÇÕES
// ==========================================================

export type FieldType = "string" | "number" | "stringEnum";

export type FieldConfig = {
  type: FieldType;
  optional?: boolean;
  nullable?: boolean;
  process?: (value: unknown) => unknown;
  values?: readonly string[];
};

export type ErrorMessages = {
  notFound?: string;
  invalidId?: string;
  foreignKey?: string;
  hasRelations?: string;
};

export type RouteHook = (
  request: FastifyRequest,
  reply: FastifyReply,
) => Promise<void> | void;

export type RouteOptions = {
  app: FastifyInstance;
  path: string;
  model: CrudModel;
  idField?: string;
  fields: Record<string, FieldConfig>;
  select: Record<string, boolean>;
  messages?: ErrorMessages;

  /**
   * Permite disponibilizar as rotas sem autenticação.
   * Por padrão, todas as rotas exigem um usuário autenticado.
   */
  public?: boolean;

  preHandler?: {
    all?: RouteHook[];
    read?: RouteHook[];
    write?: RouteHook[];
  };
};

/**
 * Métodos que um modelo disponível no Prisma pode ter.
 */
export type CrudModel = {
  findMany(args: any): Promise<any>;
  findUnique(args: any): Promise<any>;
  create(args: any): Promise<any>;
  update(args: any): Promise<any>;
  delete(args: any): Promise<any>;
};

// ==========================================================
// AUTENTICAÇÃO E AUTORIZAÇÃO
// ==========================================================

/**
 * Hierarquia de permissões:
 *
 * MONITOR < PROFESSOR < GERENTE
 */
const ROLE_LEVEL: Record<TipoUsuario, number> = {
  MONITOR: 1,
  PROFESSOR: 2,
  GERENTE: 3,
};

/**
 * Armazena as requisições cujo JWT já foi validado.
 *
 * Evita executar jwtVerify repetidamente quando vários
 * hooks da mesma rota exigem autenticação.
 *
 * WeakSet não mantém referências permanentes às requisições.
 */
const verifiedRequests = new WeakSet<FastifyRequest>();

/**
 * Exige que o usuário esteja autenticado.
 */
export async function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  if (reply.sent) {
    return;
  }

  if (verifiedRequests.has(request)) {
    return;
  }

  try {
    await request.jwtVerify();

    verifiedRequests.add(request);
  } catch (error) {
    request.log.error(error, "Falha ao validar JWT");

    reply.status(401).send({
      message: "Token inválido ou expirado.",
    });

    return;
  }
}

/**
 * Exige um nível mínimo de permissão.
 *
 * requireRole("MONITOR"):
 * MONITOR, PROFESSOR e GERENTE.
 *
 * requireRole("PROFESSOR"):
 * PROFESSOR e GERENTE.
 *
 * requireRole("GERENTE"):
 * Somente GERENTE.
 */
export function requireRole(minRole: TipoUsuario): RouteHook {
  return async (request, reply): Promise<void> => {
    await requireAuth(request, reply);

    if (reply.sent) {
      return;
    }

    const user = request.user as {
      tipo?: unknown;
    };

    const role = user.tipo;

    const userLevel =
      typeof role === "string" &&
      Object.prototype.hasOwnProperty.call(ROLE_LEVEL, role)
        ? ROLE_LEVEL[role as TipoUsuario]
        : 0;

    const requiredLevel = ROLE_LEVEL[minRole];

    if (
      !Object.prototype.hasOwnProperty.call(ROLE_LEVEL, minRole) ||
      userLevel < requiredLevel
    ) {
      reply.status(403).send({
        message: "Você não tem permissão para realizar esta operação.",
      });

      return;
    }
  };
}

// ==========================================================
// FUNÇÕES AUXILIARES
// ==========================================================

/**
 * Verifica se o valor recebido é um objeto válido.
 */
function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

// ==========================================================
// CONFIGURAÇÃO DAS ROTAS CRUD
// ==========================================================

/**
 * Organiza as rotas CRUD para um modelo específico
 * do banco de dados.
 */
export function setupCrudRoutes(options: RouteOptions): void {
  const { app, path, model, fields, select } = options;

  const idField = options.idField ?? "id";
  const idConfig = fields[idField];

  if (!idConfig) {
    throw new Error(
      `O campo de identificação "${idField}" não foi configurado.`,
    );
  }

  if (idConfig.type !== "number") {
    throw new Error(
      `O campo de identificação "${idField}" deve ser numérico.`,
    );
  }

  const duplicateMessage = "Registro já cadastrado.";

  const messages: ErrorMessages = {
    notFound: "Registro não encontrado.",
    invalidId: "ID inválido.",
    foreignKey: "Um ou mais IDs inválidos.",
    hasRelations: "Registro possui registros vinculados.",
    ...options.messages,
  };

  // ========================================================
  // MIDDLEWARES DAS ROTAS
  // ========================================================

  /**
   * Por padrão, todas as rotas exigem autenticação.
   * A exceção deve ser declarada explicitamente com public: true.
   */
  const authHandlers: RouteHook[] = options.public
    ? []
    : [requireAuth];

  const allHandlers = options.preHandler?.all ?? [];

  const readHandlers: RouteHook[] = [
    ...authHandlers,
    ...allHandlers,
    ...(options.preHandler?.read ?? []),
  ];

  const writeHandlers: RouteHook[] = [
    ...authHandlers,
    ...allHandlers,
    ...(options.preHandler?.write ?? []),
  ];

  // ========================================================
  // VALIDAÇÃO E PROCESSAMENTO DOS CAMPOS
  // ========================================================

  /**
   * Converte e valida um campo conforme sua configuração.
   */
  const processField = (
    fieldName: string,
    value: unknown,
  ): unknown | undefined => {
    const config = fields[fieldName];

    if (!config || value === null || value === undefined) {
      return undefined;
    }

    let processedValue: unknown = value;

    // ----------------------------------------------
    // NUMBER
    // ----------------------------------------------

    if (config.type === "number") {
      if (typeof value === "number") {
        processedValue = value;
      } else if (
        typeof value === "string" &&
        value.trim() !== ""
      ) {
        processedValue = Number(value);
      } else {
        return undefined;
      }

      if (
        typeof processedValue !== "number" ||
        !Number.isFinite(processedValue)
      ) {
        return undefined;
      }
    }

    // ----------------------------------------------
    // STRING
    // ----------------------------------------------

    if (config.type === "string") {
      if (typeof value !== "string") {
        return undefined;
      }

      processedValue = value;
    }

    // ----------------------------------------------
    // STRING ENUM
    // ----------------------------------------------

    if (config.type === "stringEnum") {
      if (typeof value !== "string") {
        return undefined;
      }

      const allowedValues = config.values;

      if (
        !allowedValues ||
        !allowedValues.includes(value)
      ) {
        return undefined;
      }

      processedValue = value;
    }

    // ----------------------------------------------
    // PROCESSAMENTO PERSONALIZADO
    // ----------------------------------------------

    if (config.process) {
      try {
        processedValue = config.process(processedValue);
      } catch {
        return undefined;
      }
    }

    if (
      processedValue === undefined ||
      processedValue === null
    ) {
      return undefined;
    }

    return processedValue;
  };

  /**
   * Valida identificadores inteiros positivos.
   */
  const parseId = (id: unknown): number | undefined => {
    let normalizedId: unknown = id;

    if (typeof id === "string") {
      const trimmedId = id.trim();

      if (!/^\d+$/.test(trimmedId)) {
        return undefined;
      }

      normalizedId = Number(trimmedId);
    }

    const processedId = processField(
      idField,
      normalizedId,
    );

    if (
      typeof processedId !== "number" ||
      !Number.isSafeInteger(processedId) ||
      processedId <= 0
    ) {
      return undefined;
    }

    return processedId;
  };

  // ========================================================
  // TRATAMENTO DE ERROS DO PRISMA
  // ========================================================

  const handlePrismaError = (
    error: unknown,
    reply: FastifyReply,
  ): FastifyReply => {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError
    ) {
      if (error.code === "P2025") {
        return reply.status(404).send({
          message: messages.notFound,
        });
      }

      if (error.code === "P2002") {
        return reply.status(409).send({
          message: duplicateMessage,
        });
      }

      if (error.code === "P2003") {
        return reply.status(400).send({
          message: messages.foreignKey,
        });
      }

      if (error.code === "P2014") {
        return reply.status(409).send({
          message: messages.hasRelations,
        });
      }
    }

    throw error;
  };

  // ========================================================
  // VALIDAÇÃO DO BODY
  // ========================================================

  type ParseBodyRet =
    | {
        valid: true;
        value: Record<string, unknown>;
      }
    | {
        valid: false;
        message: string;
      };

  /**
   * Valida os dados recebidos nas operações de criação
   * e atualização.
   *
   * partial = false:
   * Exige os campos obrigatórios.
   *
   * partial = true:
   * Valida somente os campos enviados.
   */
  const parseBody = (
    body: unknown,
    partial: boolean,
  ): ParseBodyRet => {
    if (!isRecord(body)) {
      return {
        valid: false,
        message:
          "O corpo da requisição deve ser um objeto válido.",
      };
    }

    const value: Record<string, unknown> = {};
    const badFields: string[] = [];

    // ----------------------------------------------
    // CAMPOS NÃO CONFIGURADOS
    // ----------------------------------------------

    const unknownFields = Object.keys(body).filter(
      (fieldName) =>
        !Object.prototype.hasOwnProperty.call(
          fields,
          fieldName,
        ),
    );

    if (unknownFields.length > 0) {
      return {
        valid: false,
        message:
          "Campos não permitidos: " +
          unknownFields.join(", "),
      };
    }

    // ----------------------------------------------
    // VALIDAÇÃO DOS CAMPOS CONFIGURADOS
    // ----------------------------------------------

    for (const [fieldName, config] of Object.entries(fields)) {
      /*
       * O identificador é gerado pelo banco na criação
       * e controlado pela URL na atualização.
       */
      if (fieldName === idField) {
        continue;
      }

      const hasField = Object.prototype.hasOwnProperty.call(
        body,
        fieldName,
      );

      const fieldValue = body[fieldName];

      // --------------------------------------------
      // CAMPO AUSENTE
      // --------------------------------------------

      if (!hasField || fieldValue === undefined) {
        if (!partial && !config.optional) {
          badFields.push(fieldName);
        }

        continue;
      }

      // --------------------------------------------
      // CAMPO NULO
      // --------------------------------------------

      if (fieldValue === null) {
        if (config.nullable) {
          value[fieldName] = null;
        } else {
          badFields.push(
            `${fieldName} (não aceita valor nulo)`,
          );
        }

        continue;
      }

      // --------------------------------------------
      // VALIDAÇÃO DO VALOR
      // --------------------------------------------

      const processedValue = processField(
        fieldName,
        fieldValue,
      );

      if (processedValue === undefined) {
        badFields.push(
          `${fieldName} (dados inválidos)`,
        );

        continue;
      }

      // --------------------------------------------
      // STRINGS VAZIAS
      // --------------------------------------------

      if (
        config.type === "string" &&
        typeof processedValue === "string" &&
        processedValue.trim().length === 0 &&
        !config.optional
      ) {
        badFields.push(fieldName);
        continue;
      }

      value[fieldName] = processedValue;
    }

    if (badFields.length > 0) {
      return {
        valid: false,
        message:
          "Campos ausentes ou inválidos: " +
          badFields.join(", "),
      };
    }

    return {
      valid: true,
      value,
    };
  };

  type ParamMap = Record<string, unknown>;

  // ========================================================
  // FIND MANY
  // GET /recurso
  // ========================================================

  app.get(
    path,
    { preHandler: readHandlers },
    async (request, reply) => {
      const query = request.query as ParamMap;
      const where: ParamMap = {};

      for (const fieldName of Object.keys(fields)) {
        const queryValue = query[fieldName];

        if (queryValue === undefined) {
          continue;
        }

        const processedValue =
          fieldName === idField
            ? parseId(queryValue)
            : processField(fieldName, queryValue);

        if (processedValue === undefined) {
          return reply.status(400).send({
            message: `Filtro inválido: ${fieldName}.`,
          });
        }

        where[fieldName] = processedValue;
      }

      return await model.findMany({
        where,
        select,
      });
    },
  );

  // ========================================================
  // FIND UNIQUE
  // GET /recurso/:id
  // ========================================================

  app.get(
    `${path}/:id`,
    { preHandler: readHandlers },
    async (request, reply) => {
      const { id } = request.params as {
        id: string;
      };

      const parsedId = parseId(id);

      if (parsedId === undefined) {
        return reply.status(400).send({
          message: messages.invalidId,
        });
      }

      const record = await model.findUnique({
        where: {
          [idField]: parsedId,
        },
        select,
      });

      if (!record) {
        return reply.status(404).send({
          message: messages.notFound,
        });
      }

      return record;
    },
  );

  // ========================================================
  // CREATE
  // POST /recurso
  // ========================================================

  app.post(
    path,
    { preHandler: writeHandlers },
    async (request, reply) => {
      const data = parseBody(
        request.body,
        false,
      );

      if (!data.valid) {
        return reply.status(400).send({
          message: data.message,
        });
      }

      try {
        const record = await model.create({
          data: data.value,
          select,
        });

        return reply.status(201).send(record);
      } catch (error) {
        return handlePrismaError(error, reply);
      }
    },
  );

  // ========================================================
  // UPDATE
  // PUT /recurso/:id
  // ========================================================

  app.put(
    `${path}/:id`,
    { preHandler: writeHandlers },
    async (request, reply) => {
      const { id } = request.params as {
        id: string;
      };

      const parsedId = parseId(id);

      if (parsedId === undefined) {
        return reply.status(400).send({
          message: messages.invalidId,
        });
      }

      const data = parseBody(
        request.body,
        false,
      );

      if (!data.valid) {
        return reply.status(400).send({
          message: data.message,
        });
      }

      try {
        const record = await model.update({
          where: {
            [idField]: parsedId,
          },
          data: data.value,
          select,
        });

        return reply.status(200).send(record);
      } catch (error) {
        return handlePrismaError(error, reply);
      }
    },
  );

  // ========================================================
  // PATCH
  // PATCH /recurso/:id
  // ========================================================

  app.patch(
    `${path}/:id`,
    { preHandler: writeHandlers },
    async (request, reply) => {
      const { id } = request.params as {
        id: string;
      };

      const parsedId = parseId(id);

      if (parsedId === undefined) {
        return reply.status(400).send({
          message: messages.invalidId,
        });
      }

      const data = parseBody(
        request.body,
        true,
      );

      if (!data.valid) {
        return reply.status(400).send({
          message: data.message,
        });
      }

      if (Object.keys(data.value).length === 0) {
        return reply.status(400).send({
          message: "Nenhum dado válido foi informado.",
        });
      }

      try {
        const record = await model.update({
          where: {
            [idField]: parsedId,
          },
          data: data.value,
          select,
        });

        return reply.status(200).send(record);
      } catch (error) {
        return handlePrismaError(error, reply);
      }
    },
  );

  // ========================================================
  // DELETE
  // DELETE /recurso/:id
  // ========================================================

  app.delete(
    `${path}/:id`,
    { preHandler: writeHandlers },
    async (request, reply) => {
      const { id } = request.params as {
        id: string;
      };

      const parsedId = parseId(id);

      if (parsedId === undefined) {
        return reply.status(400).send({
          message: messages.invalidId,
        });
      }

      try {
        await model.delete({
          where: {
            [idField]: parsedId,
          },
        });

        return reply.status(204).send();
      } catch (error) {
        return handlePrismaError(error, reply);
      }
    },
  );
}

// ==========================================================
// CONFIGURAÇÕES REUTILIZÁVEIS
// ==========================================================

/**
 * Configuração para campos string que devem ser removidos
 * de espaços em branco no início e no final.
 */
export const trimmedStringFieldConfig: FieldConfig = {
  type: "string",

  process: (value: unknown) =>
    typeof value === "string"
      ? value.trim()
      : value,
};

/**
 * Gera uma configuração de validação para enums do Prisma.
 */
export function stringEnum(baseType: object): FieldConfig {
  const values = Object.values(baseType).filter(
    (value): value is string =>
      typeof value === "string",
  );

  return {
    type: "stringEnum",
    values,
  };
}