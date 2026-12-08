ALTER TABLE "participante" RENAME TO "paciente";
ALTER TABLE "paciente" RENAME CONSTRAINT "participante_pkey" TO "paciente_pkey";
ALTER TABLE "paciente" RENAME CONSTRAINT "participante_pessoaId_fkey" TO "paciente_pessoaId_fkey";
ALTER INDEX "participante_pessoaId_key" RENAME TO "paciente_pessoaId_key";

ALTER TABLE "participacao_acao" RENAME COLUMN "participanteId" TO "pacienteId";
ALTER TABLE "participacao_acao" RENAME CONSTRAINT "participacao_acao_participanteId_fkey" TO "participacao_acao_pacienteId_fkey";
ALTER INDEX "participacao_acao_participanteId_acaoId_key" RENAME TO "participacao_acao_pacienteId_acaoId_key";

ALTER TABLE "prontuario" RENAME COLUMN "participanteId" TO "pacienteId";
ALTER TABLE "prontuario" RENAME CONSTRAINT "prontuario_participanteId_fkey" TO "prontuario_pacienteId_fkey";
ALTER INDEX "prontuario_participanteId_key" RENAME TO "prontuario_pacienteId_key";
