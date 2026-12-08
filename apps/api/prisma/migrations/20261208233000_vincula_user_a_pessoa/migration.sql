-- AlterTable
ALTER TABLE "User" ADD COLUMN     "pessoaId" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "User_pessoaId_key" ON "User"("pessoaId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_pessoaId_fkey" FOREIGN KEY ("pessoaId") REFERENCES "pessoa"("id") ON DELETE SET NULL ON UPDATE CASCADE;
