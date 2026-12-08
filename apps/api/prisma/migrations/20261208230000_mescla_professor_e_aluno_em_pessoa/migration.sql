-- AlterTable
ALTER TABLE "pessoa" ADD COLUMN     "cursoId" INTEGER,
ADD COLUMN     "dataIngresso" DATE,
ADD COLUMN     "departamentoId" INTEGER,
ADD COLUMN     "matricula" VARCHAR(30),
ADD COLUMN     "periodoAtual" INTEGER,
ADD COLUMN     "vinculo" VARCHAR(80);

-- Migrate existing professor data into pessoa
UPDATE "pessoa" AS p
SET
    "departamentoId" = pr."departamentoId",
    "matricula" = pr."matricula",
    "vinculo" = pr."vinculo"
FROM "professor" AS pr
WHERE pr."pessoaId" = p."id";

-- Migrate existing aluno data into pessoa
UPDATE "pessoa" AS p
SET
    "cursoId" = a."cursoId",
    "matricula" = COALESCE(p."matricula", a."matricula"),
    "periodoAtual" = a."periodoAtual",
    "dataIngresso" = a."dataIngresso"
FROM "aluno" AS a
WHERE a."pessoaId" = p."id";

-- DropForeignKey
ALTER TABLE "aluno" DROP CONSTRAINT "aluno_cursoId_fkey";

-- DropForeignKey
ALTER TABLE "aluno" DROP CONSTRAINT "aluno_pessoaId_fkey";

-- DropForeignKey
ALTER TABLE "professor" DROP CONSTRAINT "professor_departamentoId_fkey";

-- DropForeignKey
ALTER TABLE "professor" DROP CONSTRAINT "professor_pessoaId_fkey";

-- DropTable
DROP TABLE "aluno";

-- DropTable
DROP TABLE "professor";

-- CreateIndex
CREATE UNIQUE INDEX "pessoa_matricula_key" ON "pessoa"("matricula");

-- AddForeignKey
ALTER TABLE "pessoa" ADD CONSTRAINT "pessoa_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "curso"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pessoa" ADD CONSTRAINT "pessoa_departamentoId_fkey" FOREIGN KEY ("departamentoId") REFERENCES "departamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;
