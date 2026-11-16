## Requisitos

### Requisitos Funcionais (RF)

| ID | Módulo | Requisito Funcional |
|:---:|---|---|
| RF01 | Autenticação | O sistema deve permitir que usuários realizem login utilizando e-mail e senha, retornando um token JWT com validade de 1 hora e os dados básicos do usuário. |
| RF02 | Autenticação | O sistema deve permitir o cadastro de novos operadores (`User`), contendo nome, e-mail único, CPF único, telefone e senha, com confirmação de senha no frontend. |
| RF03 | Autenticação | O sistema deve oferecer autenticação e cadastro federado por meio de uma conta Google. |
| RF04 | Estrutura Acadêmica | O sistema deve permitir o CRUD completo de Departamentos, Colegiados vinculados a departamentos e Cursos (Graduação, Especialização, Mestrado e Doutorado). |
| RF05 | Estrutura Acadêmica | O sistema deve permitir o cadastro e a manutenção de Alunos (matrícula, período atual, situação acadêmica e data de ingresso) e Professores (matrícula e vínculo), associados a uma `Pessoa`. |
| RF06 | Núcleo e Extensão | O sistema deve permitir o cadastro e a consulta de Núcleos (com resolução CONSEPE e data de aprovação), Linhas de Atuação, Tipos de Ação e Locais de Ação (Escola, UBS, Campus, Comunidade e Outros). |
| RF07 | Pessoas | O sistema deve manter um cadastro único de Pessoas, contendo CPF (11 dígitos e único), nome, data de nascimento, sexo (`M`, `F`, `OUTRO`), contatos e endereço completo. |
| RF08 | Equipe Extensionista | O sistema deve permitir cadastrar uma `Pessoa` como Membro da Equipe, classificando seu tipo (`COORDENADOR`, `DOCENTE`, `DISCENTE`, `VOLUNTARIO`, `TECNICO`), departamento, matrícula e vínculo. |
| RF09 | Equipe Extensionista | O sistema deve permitir vincular membros da equipe a ações extensionistas (`EquipeAcao`), especificando papel, data de entrada, data de saída opcional e horas dedicadas, impedindo vínculos duplicados do mesmo membro na mesma ação. |
| RF10 | Ações Extensionistas | O sistema deve permitir cadastrar e listar Ações Extensionistas, contendo título, descrição, tipo, local, linha de atuação (opcional no banco), datas de início e término, carga horária, modalidade (`PRESENCIAL`, `REMOTO`, `HIBRIDO`), público-alvo e status (`PLANEJADA`, `EM_ANDAMENTO`, `CONCLUIDA`, `CANCELADA`). |
| RF11 | Documentos | O sistema deve permitir associar Documentos (`RELATORIO`, `MATERIAL_EDUCATIVO`, `FOTO`, `VIDEO`, `OUTRO`) às ações extensionistas, contendo título, tipo e URL do arquivo, além de disponibilizar sua listagem. |
| RF12 | Participantes | O sistema deve permitir consultar Participantes da comunidade, incluindo dados pessoais, escolaridade e informações do responsável, separando automaticamente os participantes de ações em andamento daqueles pertencentes ao histórico de ações concluídas, com filtros por nome, CPF ou e-mail. |
| RF13 | Participações | O sistema deve permitir registrar e listar a Participação e Frequência dos participantes nas ações extensionistas, utilizando os estados (`PRESENTE`, `AUSENTE`, `JUSTIFICADO`), com data e observações. |
| RF14 | Prontuário Eletrônico | O sistema deve manter um Prontuário único por participante (relacionamento 1:1), contendo número do prontuário, data de abertura, tipo sanguíneo, alergias e observações gerais. |
| RF15 | Atendimento Clínico | O sistema deve permitir registrar Atendimentos vinculados a um prontuário, uma ação extensionista e um profissional (`MembroEquipe`), registrando tipo (`CONSULTA`, `TRIAGEM`, `ORIENTACAO`, `ACOMPANHAMENTO`, `OUTRO`), motivo, hipótese diagnóstica, conduta e retorno previsto. |
| RF16 | Avaliação Física | O sistema deve permitir registrar uma Avaliação Física vinculada ao atendimento (relacionamento 1:1), contemplando peso (kg), altura (cm), IMC, pressão arterial, frequência cardíaca, temperatura e saturação de O₂. |
| RF17 | Prescrição | O sistema deve permitir emitir Prescrições vinculadas a um atendimento, contendo descrição, data de validade e observações. |
| RF18 | Dashboard e Agenda | O sistema deve apresentar um painel inicial (`/dashboard`) com métricas consolidadas (pessoas atendidas, atendimentos do dia, ações comunitárias e prontuários), gráfico semanal e uma tela de Agenda (`/agenda`) para organização de consultas e retornos. |
| RF19 | Relatórios | O sistema deve disponibilizar uma visão de Relatórios (`/relatorios`) com evolução temporal da participação comunitária, indicadores percentuais (atendimentos, retornos, participação e acompanhamentos) e resumo mensal. |
| RF20 | Configurações | O sistema deve permitir que o usuário visualize e edite dados de perfil, altere sua senha e configure preferências de notificações e aparência, como modo escuro e layout compacto. |


### Requisitos Não Funcionais (RNF)

| ID | Categoria | Descrição do Requisito Não Funcional |
|:---:|---|---|
| RNF01 | Segurança (Criptografia) | As senhas dos usuários nunca devem ser armazenadas em texto plano, devendo ser processadas com hash criptográfico utilizando `bcryptjs`, com fator de custo (*salt rounds*) igual a `10`. |
| RNF02 | Segurança (Autenticação e Sessão) | A autenticação da API deve ser *stateless*, utilizando tokens JWT com tempo de expiração definido em `1h`. Além disso, as rotas privadas do frontend devem verificar a presença de sessão antes de renderizar conteúdo (`ProtectedArea`). |
| RNF03 | Segurança (Configuração) | As credenciais do banco de dados e as chaves secretas de assinatura JWT devem ser gerenciadas por meio de variáveis de ambiente (`DATABASE_URL`, `JWT_SECRET`), evitando sua exposição no código-fonte de produção. |
| RNF04 | Usabilidade e Responsividade | As interfaces de entrada (Login e Cadastro) devem adaptar-se a diferentes resoluções de tela (desktops, tablets e smartphones), possuindo regras específicas para *breakpoints* de `900px`, `600px` e `380px`. |
| RNF05 | Usabilidade e Acessibilidade | Os formulários devem fornecer feedback visual claro e acessível para estados de carregamento, sucesso e erro, utilizando regiões `aria-live="polite"` e bloqueando submissões duplicadas por meio do atributo `disabled` durante as requisições. |
| RNF06 | Integridade de Dados | O banco de dados PostgreSQL deve garantir integridade referencial por meio de chaves estrangeiras (`ON DELETE RESTRICT` / `SET NULL`) e restrições de unicidade para campos como `cpf`, `email`, `matricula`, `numeroProntuario` e a combinação `[membroId, acaoId]`. |
| RNF07 | Confiabilidade e Tratamento de Erros | A API deve interceptar erros conhecidos do ORM Prisma (`P2002` conflito/duplicidade → HTTP 409; `P2003` chave estrangeira → HTTP 400; `P2014` relação vinculada → HTTP 409; `P2025` registro não encontrado → HTTP 404), retornando mensagens legíveis em português. |
| RNF08 | Manutenibilidade e Padronização | O código-fonte deve utilizar TypeScript em modo estrito (`strict: true`) tanto no frontend quanto no backend, centralizando operações CRUD repetitivas em um módulo genérico (`setupCrudRoutes`) e realizando a sanitização de strings (`trimmedStringFieldConfig`). |
| RNF09 | Evolução de Esquema | Todas as alterações estruturais no banco de dados devem ser versionadas por meio de migrações SQL rastreáveis e acompanhadas de um script automatizado de carga inicial (*seed*) para ambientes de desenvolvimento e teste. |
| RNF10 | Desempenho | Telas que dependem de múltiplas entidades relacionais (como Equipe, Membros e Participações) devem realizar requisições concorrentes à API utilizando `Promise.all`, minimizando a latência durante o carregamento das informações. |
| RNF11 | Interoperabilidade | A comunicação entre frontend e backend deve ocorrer por meio do protocolo HTTP/REST, utilizando payloads no formato JSON e suporte a CORS habilitado no servidor Fastify. |
| RNF12 | Disponibilidade e Monitoramento | A API deve disponibilizar um endpoint dedicado de verificação de saúde (`/health`), retornando o status operacional do serviço para possibilitar o monitoramento de sua disponibilidade. |
