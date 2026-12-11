import Fastify, { type FastifyInstance } from "fastify";

import cors from "@fastify/cors";
import jwt from "@fastify/jwt";

import { authRoutes } from "./routes/auth.ts";
import { departmentsRoutes } from "./routes/departments.ts";
import { cursosRoutes } from "./routes/cursos.ts";
import { colegiadosRoutes } from "./routes/colegiados.ts";
import { nucleosRoutes } from "./routes/nucleos.ts";
import { linhasAtuacaoRoutes } from "./routes/linhasAtuacao.ts";
import { tiposAcaoRoutes } from "./routes/tiposAcao.ts";
import { locaisAcaoRoutes } from "./routes/locaisAcao.ts";
import { pessoasRoutes } from "./routes/pessoas.ts";
import { pacientesRoutes } from "./routes/pacientes.ts";
import { acoesExtensionistasRoutes } from "./routes/acoesExtensionistas.ts";
import { documentosAcaoRoutes } from "./routes/documentosAcao.ts";
import { associacoesAcaoRoutes } from "./routes/associacoesAcao.ts";
import { atendimentosRoutes } from "./routes/atendimento.ts";
import { prontuariosRoutes } from "./routes/prontuarios.ts";
import { avaliacaoFisicaRoutes } from "./routes/avaliacaoFisica.ts";
import { prescricaoRoutes } from "./routes/prescricao.ts";

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error(
    "JWT_SECRET não configurado ou possui menos de 32 caracteres.",
  );
}

const app = Fastify({
  logger: true,
});

// ==========================================================
// PLUGINS
// ==========================================================

app.register(cors, {
  origin: true,
});

// JWT registrado uma única vez no escopo principal.
app.register(jwt, {
  secret: jwtSecret,
});

// ==========================================================
// ROTAS
// ==========================================================

async function apiRoutes(instance: FastifyInstance) {
  instance.register(authRoutes);
  instance.register(cursosRoutes);
  instance.register(departmentsRoutes);
  instance.register(colegiadosRoutes);
  instance.register(nucleosRoutes);
  instance.register(linhasAtuacaoRoutes);
  instance.register(tiposAcaoRoutes);
  instance.register(locaisAcaoRoutes);
  instance.register(pessoasRoutes);
  instance.register(pacientesRoutes);
  instance.register(acoesExtensionistasRoutes);
  instance.register(documentosAcaoRoutes);
  instance.register(associacoesAcaoRoutes);
  instance.register(atendimentosRoutes);
  instance.register(prontuariosRoutes);
  instance.register(avaliacaoFisicaRoutes);
  instance.register(prescricaoRoutes);

  instance.get("/health", async () => ({
    status: "ok",
  }));
}

// Suporta requisições diretas e requisições roteadas pelo Vercel sob /api.
app.register(apiRoutes);
app.register(apiRoutes, { prefix: "/api" });

// ==========================================================
// INICIALIZAÇÃO
// ==========================================================

const start = async () => {
  try {
    const port = Number(process.env.PORT) || 3333;

    const address = await app.listen({
      port,
      host: "0.0.0.0",
    });

    app.log.info(`API iniciada em ${address}`);
  } catch (err) {
    app.log.error(err, "Erro ao iniciar a API");
    process.exit(1);
  }
};

if (!process.env.VERCEL) {
  start();
}

// ==========================================================
// HANDLER VERCEL
// ==========================================================

export default async function handler(req: any, res: any) {
  await app.ready();
  app.server.emit("request", req, res);
}