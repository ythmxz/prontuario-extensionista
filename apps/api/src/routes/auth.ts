import { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.ts";
import { Prisma } from "../generated/prisma/client.ts";
import jwt from "@fastify/jwt";
import { requireAuth } from "./common.ts";

const safeUserSelect = {
  id: true,
  email: true,
  tipo: true,
};

const authUserSelect = {
  ...safeUserSelect,
  passwordHash: true,
};

export async function authRoutes(app: FastifyInstance) {
  await app.register(jwt, {
    secret: "segredo-jwt-aleatorio-sla", // TODO: usar um segredo propriamente dito, externamente! algo tipo process.env.JWT_SECRET!
  });

  app.post("/auth/login", async (request, reply) => {
    const body = request.body as {
      email?: string;
      password?: string;
    };

    const email = body.email?.trim();

    if (!email || !body.password) {
      return reply.status(400).send({ message: "Email e senha sao obrigatorios." });
    }

    const user = await prisma.user.findFirst({
      where: { email },
      select: authUserSelect,
    });

    const authFailReply = () => reply.status(401).send({ message: "Credenciais invalidas." });

    if (!user) return authFailReply();
    if (!user.passwordHash) return authFailReply();

    const isValid = await bcrypt.compare(body.password, user.passwordHash);
    if (!isValid) return authFailReply();

    const { passwordHash, ...safeUser } = user;

    const token = app.jwt.sign(
      safeUser,
      { sub: user.id, expiresIn: "1h" },
    );

    return reply.send({ token, user: safeUser });
  });

  app.get("/auth/info", { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { sub?: string };

    if (!payload.sub) {
      return reply.status(401).send({ message: "Token inválido." });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: safeUserSelect,
    });

    if (!user) {
      return reply.status(401).send({ message: "Usuário não encontrado." });
    }

    return reply.send(user);
  });

  // criação de conta
  app.post("/auth/info", async (request, reply) => {
    const body = (request.body ?? {}) as {
      email?: string;
      password?: string;
    };

    const email = body.email?.trim();

    if (!email || !body.password) {
      return reply.status(400).send({ message: "Email e senha sao obrigatorios." });
    }

    const existing = await prisma.user.findFirst({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      return reply.status(409).send({ message: "Email ja cadastrado." });
    }

    const passwordHash = await bcrypt.hash(body.password, 10);

    try {
      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
        },
        select: safeUserSelect,
      });

      return reply.status(201).send(user);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") {
          return reply.status(409).send({ message: "Email ja cadastrado.", error: error });
        }
      }

      throw error;
    }
  });

  app.put("/auth/info", { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { sub: string };
    const id = payload.sub;

    const body = (request.body ?? {}) as {
      email?: string;
    };

    const email = body.email?.trim();
    if (!email) {
      return reply.status(400).send({ message: "Email e obrigatorio." });
    }

    const existing = await prisma.user.findFirst({
      where: { email, NOT: { id } },
      select: { id: true },
    });

    if (existing) {
      return reply.status(409).send({ message: "Email ja cadastrado." });
    }

    const ret = await prisma.user.update({
      where: { id },
      data: {
        email,
      },
      select: safeUserSelect,
    });

    return reply.status(200).send(ret);
  });

  app.patch("/auth/info", { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { sub: string };
    const id = payload.sub;

    const body = (request.body ?? {}) as {
      email?: string;
    };

    const email = body.email !== undefined ? body.email.trim() : undefined;

    if (email !== undefined) {
      if (!email) {
        return reply.status(400).send({ message: "Email invalido." });
      }

      const existing = await prisma.user.findFirst({
        where: { email, NOT: { id } },
        select: { id: true },
      });

      if (existing) {
        return reply.status(409).send({ message: "Email ja cadastrado." });
      }
    }

    const user = await prisma.user.update({
      where: { id },
      data: {
        ...(email !== undefined ? { email } : {}),
      },
      select: safeUserSelect,
    });

    return reply.status(200).send(user);
  });

  app.get("/users", async () => {
    return await prisma.user.findMany({
      select: safeUserSelect,
      orderBy: { email: "asc" },
    });
  });

}
