import { prisma } from "../src/lib/prisma.ts";

// =========================================================
// DADOS INICIAIS DE CATÁLOGO (IDEMPOTENTE)
//
// Edite as listas abaixo para definir os registros padrão
// que devem existir em qualquer ambiente (dev ou produção).
// Este script pode ser executado múltiplas vezes sem duplicar
// registros existentes.
// =========================================================

const TIPOS_ACAO_INICIAIS = [
  {
    nome: "Projeto",
    descricao: "Projeto de extensão continuada.",
  },
  {
    nome: "Programa",
    descricao: "Conjunto articulado de projetos e ações de extensão.",
  },
  {
    nome: "Curso",
    descricao: "Curso de capacitação ou formação comunitária.",
  },
  {
    nome: "Oficina",
    descricao: "Atividade prática e educativa de curta duração.",
  },
  {
    nome: "Evento",
    descricao: "Ação pontual de divulgação, encontro, palestra ou campanha.",
  },
  {
    nome: "Prestação de Serviços",
    descricao: "Atendimento ou serviço técnico-assistencial à comunidade.",
  },
] as const;

const DEPARTAMENTOS_INICIAIS = [
  {
    nome: "Departamento de Engenharias e Computação",
    sigla: "DEC",
  },
  {
    nome: "Departamento de Ciências da Saúde",
    sigla: "DCSAU",
  },
  {
    nome: "Departamento de Filosofia e Ciências Humanas",
    sigla: "DFCH",
  },
] as const;

const NUCLEOS_INICIAIS = [
  {
    departamentoSigla: "DEC",
    nome: "Núcleo Jovem Bom de Vida",
    sigla: "NJBV",
    objetivo:
      "Promover ações de extensão voltadas à integração da universidade com a comunidade.",
    dataAprovacao: new Date("2026-01-15"),
    resolucaoConsepe: "Resolução 01/2026",
  },
] as const;

const LINHAS_ATUACAO_INICIAIS = [
  {
    nucleoSigla: "NJBV",
    nome: "Educação e Extensão Comunitária",
    descricao: "Ações educativas e atividades de integração com a comunidade.",
    publicoFoco: "Comunidade Geral",
  },
  {
    nucleoSigla: "NJBV",
    nome: "Inclusão e Educação Digital",
    descricao: "Ações de inclusão digital e formação tecnológica.",
    publicoFoco: "Comunidade Geral",
  },
  {
    nucleoSigla: "NJBV",
    nome: "Promoção da Saúde",
    descricao: "Ações de promoção da saúde, prevenção e educação comunitária.",
    publicoFoco: "Usuários da Comunidade",
  },
] as const;

const LOCAIS_ACAO_INICIAIS = [
  {
    nome: "Campus Principal da UESC",
    tipo: "CAMPUS" as const,
    endereco: "Rodovia Jorge Amado, km 16",
    municipio: "Ilhéus",
  },
] as const;

type Contadores = {
  criados: number;
  existentes: number;
};

async function garantirTiposAcao(): Promise<Contadores> {
  const stats: Contadores = { criados: 0, existentes: 0 };

  for (const item of TIPOS_ACAO_INICIAIS) {
    const existente = await prisma.tipoAcao.findFirst({
      where: { nome: item.nome },
      select: { id: true },
    });

    if (existente) {
      stats.existentes++;
      continue;
    }

    await prisma.tipoAcao.create({ data: item });
    stats.criados++;
  }

  return stats;
}

async function garantirDepartamentos(): Promise<{
  stats: Contadores;
  porSigla: Map<string, number>;
}> {
  const stats: Contadores = { criados: 0, existentes: 0 };
  const porSigla = new Map<string, number>();

  for (const item of DEPARTAMENTOS_INICIAIS) {
    const existente = await prisma.departamento.findFirst({
      where: { sigla: item.sigla },
      select: { id: true },
    });

    if (existente) {
      stats.existentes++;
      porSigla.set(item.sigla, existente.id);
      continue;
    }

    const criado = await prisma.departamento.create({
      data: item,
      select: { id: true },
    });
    stats.criados++;
    porSigla.set(item.sigla, criado.id);
  }

  return { stats, porSigla };
}

async function garantirNucleos(
  departamentosPorSigla: Map<string, number>,
): Promise<{
  stats: Contadores;
  porSigla: Map<string, number>;
}> {
  const stats: Contadores = { criados: 0, existentes: 0 };
  const porSigla = new Map<string, number>();

  for (const item of NUCLEOS_INICIAIS) {
    const existente = await prisma.nucleo.findFirst({
      where: { sigla: item.sigla },
      select: { id: true },
    });

    if (existente) {
      stats.existentes++;
      porSigla.set(item.sigla, existente.id);
      continue;
    }

    const criado = await prisma.nucleo.create({
      data: {
        departamentoId: departamentosPorSigla.get(item.departamentoSigla) ?? null,
        nome: item.nome,
        sigla: item.sigla,
        objetivo: item.objetivo,
        dataAprovacao: item.dataAprovacao,
        resolucaoConsepe: item.resolucaoConsepe,
      },
      select: { id: true },
    });
    stats.criados++;
    porSigla.set(item.sigla, criado.id);
  }

  return { stats, porSigla };
}

async function garantirLinhasAtuacao(
  nucleosPorSigla: Map<string, number>,
): Promise<Contadores> {
  const stats: Contadores = { criados: 0, existentes: 0 };

  for (const item of LINHAS_ATUACAO_INICIAIS) {
    const nucleoId = nucleosPorSigla.get(item.nucleoSigla);
    if (!nucleoId) continue;

    const existente = await prisma.linhaAtuacao.findFirst({
      where: { nucleoId, nome: item.nome },
      select: { id: true },
    });

    if (existente) {
      stats.existentes++;
      continue;
    }

    await prisma.linhaAtuacao.create({
      data: {
        nucleoId,
        nome: item.nome,
        descricao: item.descricao,
        publicoFoco: item.publicoFoco,
      },
    });
    stats.criados++;
  }

  return stats;
}

async function garantirLocaisAcao(): Promise<Contadores> {
  const stats: Contadores = { criados: 0, existentes: 0 };

  for (const item of LOCAIS_ACAO_INICIAIS) {
    const existente = await prisma.localAcao.findFirst({
      where: { nome: item.nome, municipio: item.municipio },
      select: { id: true },
    });

    if (existente) {
      stats.existentes++;
      continue;
    }

    await prisma.localAcao.create({ data: item });
    stats.criados++;
  }

  return stats;
}

export async function seedBase() {
  console.log("Iniciando seed base (idempotente)...");

  const tiposAcao = await garantirTiposAcao();
  const { stats: departamentos, porSigla: depPorSigla } =
    await garantirDepartamentos();
  const { stats: nucleos, porSigla: nucleoPorSigla } =
    await garantirNucleos(depPorSigla);
  const linhasAtuacao = await garantirLinhasAtuacao(nucleoPorSigla);
  const locaisAcao = await garantirLocaisAcao();

  console.log("Seed base concluído:");
  console.log(
    `- TipoAcao: ${tiposAcao.criados} criado(s), ${tiposAcao.existentes} já existente(s)`,
  );
  console.log(
    `- Departamento: ${departamentos.criados} criado(s), ${departamentos.existentes} já existente(s)`,
  );
  console.log(
    `- Nucleo: ${nucleos.criados} criado(s), ${nucleos.existentes} já existente(s)`,
  );
  console.log(
    `- LinhaAtuacao: ${linhasAtuacao.criados} criado(s), ${linhasAtuacao.existentes} já existente(s)`,
  );
  console.log(
    `- LocalAcao: ${locaisAcao.criados} criado(s), ${locaisAcao.existentes} já existente(s)`,
  );
}

seedBase()
  .catch((error) => {
    console.error("Erro no seed base:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
