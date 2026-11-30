-- CreateEnum
CREATE TYPE "TipoUsuario" AS ENUM ('GERENTE', 'PROFESSOR', 'MONITOR');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "tipo" "TipoUsuario" NOT NULL DEFAULT 'MONITOR';
