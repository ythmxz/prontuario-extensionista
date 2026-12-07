import { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.ts";
import { Prisma } from "../generated/prisma/client.ts";
import jwt from "@fastify/jwt";
import { requireAuth } from "./common.ts";

const userSelect = {
  id: true,
  name: true,
  email: true,
  cpf: true,
  phone: true,
  passwordHash: true,
  tipo: true,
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

    const user = await prisma.user.findUnique({
      where: { email },
      select: userSelect,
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
      select: userSelect,
    });

    if (!user) {
      return reply.status(401).send({ message: "Usuário não encontrado." });
    }

    return reply.send(user);
  });

  // criação de conta
  app.post("/auth/info", async (request, reply) => {
    const body = request.body as {
      name: string;
      email: string;
      cpf: string;
      phone: string;
      password: string;
    };

    const name = body.name?.trim();
    const email = body.email?.trim();
    const cpf = body.cpf?.trim();
    const phone = body.phone?.trim();

    if (!name || !email || !cpf || !phone || !body.password) {
      return reply.status(400).send({ message: "Dados obrigatorios ausentes." });
    }

    const passwordHash = await bcrypt.hash(body.password, 10);

    try {
      const user = await prisma.user.create({
        data: {
          name,
          email,
          cpf,
          phone,
          passwordHash,
        },
        select: userSelect,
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

    const body = request.body as {
      name: string;
      email: string;
      cpf: string;
      phone: string;
    };

    const ret = await prisma.user.update({
      where: { id: id },
      data: {
        name: body.name,
        email: body.email,
        cpf: body.cpf,
        phone: body.phone,
      },
      select: userSelect,
    });

    return reply.status(200).send(ret);
  });

  app.patch("/auth/info", { preHandler: requireAuth }, async (request, reply) => {
    const payload = request.user as { sub: string };
    const id = payload.sub;

    const body = request.body as {
      name?: string;
      email?: string;
      cpf?: string;
      phone?: string;
    };

    const user = await prisma.user.update({
      where: { id: id },
      data: {
        name: body.name,
        email: body.email,
        cpf: body.cpf,
        phone: body.phone,
      },
      select: userSelect,
    });

    return reply.status(200).send(user);
  });


}
