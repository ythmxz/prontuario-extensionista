/*
  Warnings:

  - You are about to drop the column `cpf` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `phone` on the `User` table. All the data in the column will be lost.
  - You are about to alter the column `email` on the `User` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(150)`.
  - You are about to drop the column `situacao` on the `aluno` table. All the data in the column will be lost.
  - You are about to drop the column `tipo` on the `membro_equipe` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[participanteId,acaoId]` on the table `participacao_acao` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum
ALTER TYPE "NivelCurso" ADD VALUE 'OUTRO';

-- DropIndex
DROP INDEX "User_cpf_key";

-- DropIndex
DROP INDEX "User_email_key";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "cpf",
DROP COLUMN "name",
DROP COLUMN "phone",
ALTER COLUMN "email" SET DATA TYPE VARCHAR(150);

-- AlterTable
ALTER TABLE "aluno" DROP COLUMN "situacao";

-- AlterTable
ALTER TABLE "membro_equipe" DROP COLUMN "tipo";

-- DropEnum
DROP TYPE "SituacaoAluno";

-- DropEnum
DROP TYPE "TipoMembro";

-- CreateIndex
CREATE UNIQUE INDEX "participacao_acao_participanteId_acaoId_key" ON "participacao_acao"("participanteId", "acaoId");
