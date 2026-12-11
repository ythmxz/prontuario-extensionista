import type { FastifyInstance } from "fastify";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma.ts";
import {
  Prisma,
  TipoUsuario,
} from "../generated/prisma/client.ts";
import { requireAuth, requireRole } from "./common.ts";

const linkedPessoaSelect = {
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

const safeUserSelect = {
  id: true,
  email: true,
  tipo: true,
  pessoaId: true,
  pessoa: {
    select: linkedPessoaSelect,
  },
};

const authUserSelect = {
  ...safeUserSelect,
  passwordHash: true,
};

const SEXOS_VALIDOS = ["M", "F", "OUTRO"] as const;
type SexoValido = (typeof SEXOS_VALIDOS)[number];

type PessoaBody = {
  cpf?: string;
  nome?: string;
  dataNascimento?: string;
  sexo?: string;
  telefone?: string | null;
  email?: string | null;
  endereco?: string | null;
  municipio?: string | null;
  uf?: string | null;
  cursoId?: number | string | null;
  departamentoId?: number | string | null;
  matricula?: string | null;
  periodoAtual?: number | string | null;
  dataIngresso?: string | null;
  vinculo?: string | null;
};

function textoOuNull(valor?: string | null): string | null {
  const texto = valor?.trim();
  return texto ? texto : null;
}

function inteiroPositivoOuNull(
  valor: number | string | null | undefined,
): { ok: true; value: number | null } | { ok: false } {
  if (valor === undefined || valor === null || valor === "") {
    return { ok: true, value: null };
  }

  const numero = Number(valor);

  if (!Number.isInteger(numero) || numero <= 0) {
    return { ok: false };
  }

  return { ok: true, value: numero };
}

function dataOuNull(
  valor: string | null | undefined,
): { ok: true; value: Date | null } | { ok: false } {
  if (valor === undefined || valor === null || valor.trim() === "") {
    return { ok: true, value: null };
  }

  const data = new Date(valor);

  if (Number.isNaN(data.getTime())) {
    return { ok: false };
  }

  return { ok: true, value: data };
}

export async function authRoutes(app: FastifyInstance) {
  // O JWT é registrado globalmente em server.mts.

  // ========================================================
  // LOGIN
  // ========================================================

  app.post("/auth/login", async (request, reply) => {
    const body = request.body as {
      email?: string;
      password?: string;
    };

    const email = body.email?.trim();

    if (!email || !body.password) {
      return reply
        .status(400)
        .send({ message: "Email e senha sao obrigatorios." });
    }

    const user = await prisma.user.findFirst({
      where: { email },
      select: authUserSelect,
    });

    const authFailReply = () =>
      reply.status(401).send({ message: "Credenciais invalidas." });

    if (!user) return authFailReply();
    if (!user.passwordHash) return authFailReply();

    const isValid = await bcrypt.compare(
      body.password,
      user.passwordHash,
    );

    if (!isValid) return authFailReply();

    const { passwordHash, ...safeUser } = user;

    const token = app.jwt.sign(
      {
        id: safeUser.id,
        email: safeUser.email,
        tipo: safeUser.tipo,
        pessoaId: safeUser.pessoaId,
      },
      { sub: user.id, expiresIn: "1h" },
    );

    return reply.send({ token, user: safeUser });
  });

  // ========================================================
  // INFORMAÇÕES DA CONTA AUTENTICADA
  // ========================================================

  app.get(
    "/auth/info",
    { preHandler: requireAuth },
    async (request, reply) => {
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
    },
  );

  // ========================================================
  // CRIAÇÃO DE CONTA
  // ========================================================

  app.post("/auth/info", async (request, reply) => {
    const body = (request.body ?? {}) as {
      email?: string;
      password?: string;
    };

    const email = body.email?.trim();

    if (!email || !body.password) {
      return reply
        .status(400)
        .send({ message: "Email e senha sao obrigatorios." });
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
          tipo: TipoUsuario.MONITOR,
        },
        select: safeUserSelect,
      });

      return reply.status(201).send(user);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002") {
          return reply
            .status(409)
            .send({ message: "Email ja cadastrado." });
        }
      }

      throw error;
    }
  });

  // ========================================================
  // ATUALIZAÇÃO DO EMAIL
  // ========================================================

  app.put(
    "/auth/info",
    { preHandler: requireAuth },
    async (request, reply) => {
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
    },
  );

  app.patch(
    "/auth/info",
    { preHandler: requireAuth },
    async (request, reply) => {
      const payload = request.user as { sub: string };
      const id = payload.sub;

      const body = (request.body ?? {}) as {
        email?: string;
      };

      const email =
        body.email !== undefined
          ? body.email.trim()
          : undefined;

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
    },
  );

  // ========================================================
  // CRIAR E VINCULAR PESSOA À CONTA AUTENTICADA
  // ========================================================

  app.post(
    "/auth/pessoa",
    { preHandler: requireAuth },
    async (request, reply) => {
      const payload = request.user as { sub?: string };

      if (!payload.sub) {
        return reply.status(401).send({ message: "Token inválido." });
      }

      const conta = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, pessoaId: true },
      });

      if (!conta) {
        return reply.status(401).send({ message: "Usuário não encontrado." });
      }

      if (conta.pessoaId) {
        return reply
          .status(409)
          .send({ message: "Esta conta já possui uma pessoa vinculada." });
      }

      const body = (request.body ?? {}) as PessoaBody;
      const nome = body.nome?.trim();
      const cpf = body.cpf?.replace(/\D/g, "");
      const uf = body.uf?.trim().toUpperCase();
      const matricula = textoOuNull(body.matricula);

      if (!nome) {
        return reply.status(400).send({ message: "Nome é obrigatório." });
      }

      if (!cpf || cpf.length !== 11) {
        return reply
          .status(400)
          .send({ message: "CPF deve ter 11 dígitos." });
      }

      const dataNascimentoRes = dataOuNull(body.dataNascimento);

      if (!dataNascimentoRes.ok || !dataNascimentoRes.value) {
        return reply
          .status(400)
          .send({ message: "Data de nascimento inválida." });
      }

      if (!body.sexo || !SEXOS_VALIDOS.includes(body.sexo as SexoValido)) {
        return reply.status(400).send({ message: "Sexo inválido." });
      }

      if (uf && uf.length !== 2) {
        return reply
          .status(400)
          .send({ message: "UF deve ter 2 letras." });
      }

      const cursoIdRes = inteiroPositivoOuNull(body.cursoId);

      if (!cursoIdRes.ok) {
        return reply.status(400).send({ message: "Curso inválido." });
      }

      const departamentoIdRes = inteiroPositivoOuNull(body.departamentoId);

      if (!departamentoIdRes.ok) {
        return reply.status(400).send({ message: "Departamento inválido." });
      }

      const periodoAtualRes = inteiroPositivoOuNull(body.periodoAtual);

      if (!periodoAtualRes.ok) {
        return reply.status(400).send({ message: "Período atual inválido." });
      }

      const dataIngressoRes = dataOuNull(body.dataIngresso);

      if (!dataIngressoRes.ok) {
        return reply
          .status(400)
          .send({ message: "Data de ingresso inválida." });
      }

      const cpfExistente = await prisma.pessoa.findUnique({
        where: { cpf },
        select: { id: true },
      });

      if (cpfExistente) {
        return reply
          .status(409)
          .send({ message: "Já existe uma pessoa cadastrada com este CPF." });
      }

      if (matricula) {
        const matriculaExistente = await prisma.pessoa.findUnique({
          where: { matricula },
          select: { id: true },
        });

        if (matriculaExistente) {
          return reply.status(409).send({
            message: "Já existe uma pessoa cadastrada com esta matrícula.",
          });
        }
      }

      try {
        const userAtualizado = await prisma.user.update({
          where: { id: conta.id },
          data: {
            pessoa: {
              create: {
                cpf,
                nome,
                dataNascimento: dataNascimentoRes.value,
                sexo: body.sexo as SexoValido,
                telefone: textoOuNull(body.telefone),
                email: textoOuNull(body.email),
                endereco: textoOuNull(body.endereco),
                municipio: textoOuNull(body.municipio),
                uf: uf || null,
                cursoId: cursoIdRes.value,
                departamentoId: departamentoIdRes.value,
                matricula,
                periodoAtual: periodoAtualRes.value,
                dataIngresso: dataIngressoRes.value,
                vinculo: textoOuNull(body.vinculo),
              },
            },
          },
          select: safeUserSelect,
        });

        return reply.status(201).send(userAtualizado);
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
          if (error.code === "P2002") {
            return reply
              .status(409)
              .send({ message: "CPF ou matrícula já cadastrado." });
          }

          if (error.code === "P2003") {
            return reply
              .status(400)
              .send({ message: "Curso ou departamento informado não existe." });
          }
        }

        throw error;
      }
    },
  );

  // ========================================================
  // EDITAR DADOS DA PESSOA VINCULADA À CONTA AUTENTICADA
  // ========================================================

  app.patch(
    "/auth/pessoa",
    { preHandler: requireAuth },
    async (request, reply) => {
      const payload = request.user as { sub?: string };

      if (!payload.sub) {
        return reply.status(401).send({ message: "Token inválido." });
      }

      const conta = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, pessoaId: true },
      });

      if (!conta) {
        return reply.status(401).send({ message: "Usuário não encontrado." });
      }

      if (!conta.pessoaId) {
        return reply
          .status(404)
          .send({ message: "Nenhuma pessoa vinculada a esta conta." });
      }

      const body = (request.body ?? {}) as PessoaBody;
      const updateData: Prisma.PessoaUncheckedUpdateInput = {};

      if (body.nome !== undefined) {
        const nome = body.nome.trim();

        if (!nome) {
          return reply.status(400).send({ message: "Nome é obrigatório." });
        }

        updateData.nome = nome;
      }

      if (body.cpf !== undefined) {
        const cpf = body.cpf.replace(/\D/g, "");

        if (cpf.length !== 11) {
          return reply
            .status(400)
            .send({ message: "CPF deve ter 11 dígitos." });
        }

        const cpfExistente = await prisma.pessoa.findFirst({
          where: { cpf, NOT: { id: conta.pessoaId } },
          select: { id: true },
        });

        if (cpfExistente) {
          return reply
            .status(409)
            .send({ message: "Já existe uma pessoa cadastrada com este CPF." });
        }

        updateData.cpf = cpf;
      }

      if (body.dataNascimento !== undefined) {
        const dataRes = dataOuNull(body.dataNascimento);

        if (!dataRes.ok || !dataRes.value) {
          return reply
            .status(400)
            .send({ message: "Data de nascimento inválida." });
        }

        updateData.dataNascimento = dataRes.value;
      }

      if (body.sexo !== undefined) {
        if (!SEXOS_VALIDOS.includes(body.sexo as SexoValido)) {
          return reply.status(400).send({ message: "Sexo inválido." });
        }

        updateData.sexo = body.sexo as SexoValido;
      }

      if (body.telefone !== undefined) {
        updateData.telefone = textoOuNull(body.telefone);
      }

      if (body.email !== undefined) {
        updateData.email = textoOuNull(body.email);
      }

      if (body.endereco !== undefined) {
        updateData.endereco = textoOuNull(body.endereco);
      }

      if (body.municipio !== undefined) {
        updateData.municipio = textoOuNull(body.municipio);
      }

      if (body.uf !== undefined) {
        const uf = body.uf?.trim().toUpperCase() || null;

        if (uf && uf.length !== 2) {
          return reply
            .status(400)
            .send({ message: "UF deve ter 2 letras." });
        }

        updateData.uf = uf;
      }

      if (body.cursoId !== undefined) {
        const cursoRes = inteiroPositivoOuNull(body.cursoId);

        if (!cursoRes.ok) {
          return reply.status(400).send({ message: "Curso inválido." });
        }

        updateData.cursoId = cursoRes.value;
      }

      if (body.departamentoId !== undefined) {
        const depRes = inteiroPositivoOuNull(body.departamentoId);

        if (!depRes.ok) {
          return reply.status(400).send({ message: "Departamento inválido." });
        }

        updateData.departamentoId = depRes.value;
      }

      if (body.matricula !== undefined) {
        const matricula = textoOuNull(body.matricula);

        if (matricula) {
          const matriculaExistente = await prisma.pessoa.findFirst({
            where: { matricula, NOT: { id: conta.pessoaId } },
            select: { id: true },
          });

          if (matriculaExistente) {
            return reply.status(409).send({
              message: "Já existe uma pessoa cadastrada com esta matrícula.",
            });
          }
        }

        updateData.matricula = matricula;
      }

      if (body.periodoAtual !== undefined) {
        const periodoRes = inteiroPositivoOuNull(body.periodoAtual);

        if (!periodoRes.ok) {
          return reply.status(400).send({ message: "Período atual inválido." });
        }

        updateData.periodoAtual = periodoRes.value;
      }

      if (body.dataIngresso !== undefined) {
        const ingressoRes = dataOuNull(body.dataIngresso);

        if (!ingressoRes.ok) {
          return reply
            .status(400)
            .send({ message: "Data de ingresso inválida." });
        }

        updateData.dataIngresso = ingressoRes.value;
      }

      if (body.vinculo !== undefined) {
        updateData.vinculo = textoOuNull(body.vinculo);
      }

      try {
        await prisma.pessoa.update({
          where: { id: conta.pessoaId },
          data: updateData,
        });

        const userAtualizado = await prisma.user.findUnique({
          where: { id: conta.id },
          select: safeUserSelect,
        });

        return reply.status(200).send(userAtualizado);
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
          if (error.code === "P2002") {
            return reply
              .status(409)
              .send({ message: "CPF ou matrícula já cadastrado." });
          }

          if (error.code === "P2003") {
            return reply
              .status(400)
              .send({ message: "Curso ou departamento informado não existe." });
          }
        }

        throw error;
      }
    },
  );

  // ========================================================
  // LISTAGEM DE USUÁRIOS
  // Somente GERENTE
  // ========================================================

  app.get(
    "/users",
    { preHandler: requireRole(TipoUsuario.GERENTE) },
    async () => {
      return await prisma.user.findMany({
        select: {
          id: true,
          email: true,
          tipo: true,
          pessoaId: true,
          pessoa: {
            select: {
              id: true,
              nome: true,
            },
          },
        },
        orderBy: { email: "asc" },
      });
    },
  );
}