-- DropForeignKey
ALTER TABLE "atendimento" DROP CONSTRAINT "atendimento_profissionalId_fkey";

-- Migrate existing atendimento.profissionalId from membro_equipe.id to pessoa.id
UPDATE "atendimento" AS a
SET "profissionalId" = m."pessoaId"
FROM "membro_equipe" AS m
WHERE a."profissionalId" = m."id";

-- DropForeignKey
ALTER TABLE "equipe_acao" DROP CONSTRAINT "equipe_acao_acaoId_fkey";

-- DropForeignKey
ALTER TABLE "equipe_acao" DROP CONSTRAINT "equipe_acao_membroId_fkey";

-- DropForeignKey
ALTER TABLE "membro_equipe" DROP CONSTRAINT "membro_equipe_departamentoId_fkey";

-- DropForeignKey
ALTER TABLE "membro_equipe" DROP CONSTRAINT "membro_equipe_pessoaId_fkey";

-- DropTable
DROP TABLE "equipe_acao";

-- DropTable
DROP TABLE "membro_equipe";

-- CreateTable
CREATE TABLE "coordenador_acao" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "acaoId" INTEGER NOT NULL,

    CONSTRAINT "coordenador_acao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "autor_acao" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "acaoId" INTEGER NOT NULL,

    CONSTRAINT "autor_acao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "membro_acao" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "acaoId" INTEGER NOT NULL,

    CONSTRAINT "membro_acao_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "coordenador_acao_userId_acaoId_key" ON "coordenador_acao"("userId", "acaoId");

-- CreateIndex
CREATE UNIQUE INDEX "autor_acao_userId_acaoId_key" ON "autor_acao"("userId", "acaoId");

-- CreateIndex
CREATE UNIQUE INDEX "membro_acao_userId_acaoId_key" ON "membro_acao"("userId", "acaoId");

-- AddForeignKey
ALTER TABLE "coordenador_acao" ADD CONSTRAINT "coordenador_acao_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coordenador_acao" ADD CONSTRAINT "coordenador_acao_acaoId_fkey" FOREIGN KEY ("acaoId") REFERENCES "acao_extensionista"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "autor_acao" ADD CONSTRAINT "autor_acao_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "autor_acao" ADD CONSTRAINT "autor_acao_acaoId_fkey" FOREIGN KEY ("acaoId") REFERENCES "acao_extensionista"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "membro_acao" ADD CONSTRAINT "membro_acao_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "membro_acao" ADD CONSTRAINT "membro_acao_acaoId_fkey" FOREIGN KEY ("acaoId") REFERENCES "acao_extensionista"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "atendimento" ADD CONSTRAINT "atendimento_profissionalId_fkey" FOREIGN KEY ("profissionalId") REFERENCES "pessoa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
