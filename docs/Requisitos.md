## Requisitos

### Requisitos Funcionais (RF)

| ID | Módulo | Requisito Funcional |
|:---:|---|---|
| RF01 | Autenticação | O sistema deve permitir que usuários realizem login utilizando e-mail e senha, retornando um token JWT com validade de 1 hora e os dados básicos do usuário (incluindo o perfil). |
| RF02 | Autenticação | O sistema deve permitir o cadastro de novos usuários (`User`), contendo nome, e-mail único, CPF único, telefone, senha (com confirmação no frontend) e **perfil** (`GERENTE`, `PROFESSOR` ou `MONITOR`). |
| RF03 | Controle de Acesso | O sistema deve restringir as funcionalidades conforme o perfil: **Gerente** cria e administra (projetos base, estrutura acadêmica, núcleos, tipos e locais); **Professor** cadastra ações dos projetos que coordena; **Monitor** cadastra escolas e outros monitores e controla frequência e entrega de autorizações. O perfil Gerente herda as permissões de Professor, e este as de Monitor. O público beneficiado **não é usuário** do sistema. |
| RF04 | Estrutura Acadêmica | O sistema deve permitir o CRUD de Departamentos, Colegiados vinculados a departamentos e Cursos (Graduação, Especialização, Mestrado e Doutorado). *(A validar: parte pode ser provida pelo SIGAA.)* |
| RF05 | Estrutura Acadêmica | O sistema deve permitir o cadastro e a manutenção de Monitores/Alunos (matrícula, período atual, situação acadêmica e data de ingresso) e Professores (matrícula e vínculo), associados a uma `Pessoa`. *(A validar: parte pode ser provida pelo SIGAA.)* |
| RF06 | Núcleo e Extensão | O sistema deve permitir o cadastro e a consulta de Núcleos (com resolução CONSEPE e data de aprovação), Linhas de Atuação, Tipos de Ação e Locais de Ação (Escola, UBS, Campus, Comunidade e Outros). |
| RF07 | Pessoas | O sistema deve manter um cadastro único de Pessoas, contendo CPF (11 dígitos e único), nome, data de nascimento, sexo (`M`, `F`, `OUTRO`), contatos e endereço completo. |
| RF08 | Projetos de Extensão | O sistema deve permitir cadastrar e consultar **Projetos de Extensão**, contendo título, resumo, coordenador (professor), núcleo, linha de atuação, status e tipo: **com prazo** (geralmente 24 meses, com data de término obrigatória) ou de **ação continuada** (sem data de término). |
| RF09 | Equipe do Projeto | O sistema deve permitir vincular professores e monitores à equipe do projeto, informando papel, data de entrada e data de saída opcional, impedindo vínculo duplicado da mesma pessoa no mesmo projeto. |
| RF10 | Ações Extensionistas | O sistema deve permitir cadastrar e listar Ações Extensionistas **vinculadas a um projeto**, contendo título, tipo, local, linha de atuação (opcional), datas de início e término, carga horária, modalidade (`PRESENCIAL`, `REMOTO`, `HIBRIDO`), público-alvo, status (`PLANEJADA`, `EM_ANDAMENTO`, `CONCLUIDA`, `CANCELADA`) e **coordenador da ação**, que pode ou não ser o coordenador do projeto. |
| RF11 | Equipe da Ação | O sistema deve permitir montar a equipe de cada ação (`EquipeAcao`), independente da equipe do projeto (podendo coincidir), especificando papel, data de entrada, data de saída opcional e horas dedicadas, impedindo vínculo duplicado do mesmo membro na mesma ação. |
| RF12 | Descrição da Ação | O sistema deve permitir descrever a ação no formato de proposta de projeto: resumo, introdução, objetivos, metodologia, resultados esperados e resultados obtidos. |
| RF13 | Documentos | O sistema deve permitir associar Documentos (`RELATORIO`, `MATERIAL_EDUCATIVO`, `FOTO`, `VIDEO`, `OUTRO`) às ações, contendo título, tipo e URL do arquivo, além de disponibilizar sua listagem. |
| RF14 | Escolas e Público | O sistema deve permitir que monitores cadastrem Escolas e os Participantes (público beneficiado, geralmente alunos), registrando escola e **série**, e permitir filtrar participantes por escola, série, nome, CPF ou e-mail, separando os de ações em andamento dos de ações concluídas. |
| RF15 | Frequência | O sistema deve permitir registrar e listar a **lista de presença por ação**, com os estados (`PRESENTE`, `AUSENTE`, `JUSTIFICADO`), data e observações. |
| RF16 | Autorização dos Responsáveis | Para ações que exijam autorização dos pais/responsáveis, o sistema deve registrar, por participante e ação, se a autorização foi entregue (sim/não) e a data. *(Em aberto: anexar foto da ficha preenchida.)* |
| RF17 | Prontuário Eletrônico | O sistema deve manter um Prontuário único por participante (1:1), contendo número, data de abertura, tipo sanguíneo, alergias e observações gerais. |
| RF18 | Atendimento Clínico | O sistema deve permitir registrar Atendimentos vinculados a um prontuário, uma ação e um profissional, registrando tipo (`CONSULTA`, `TRIAGEM`, `ORIENTACAO`, `ACOMPANHAMENTO`, `OUTRO`), motivo, hipótese diagnóstica, conduta e retorno previsto. |
| RF19 | Avaliação Física | O sistema deve permitir registrar uma Avaliação Física vinculada ao atendimento (1:1), com peso (kg), altura (cm), IMC, pressão arterial, frequência cardíaca, temperatura e saturação de O₂. |
| RF20 | Prescrição | O sistema deve permitir emitir Prescrições vinculadas a um atendimento, contendo descrição, data de validade e observações. |
| RF21 | Dashboard e Agenda | O sistema deve apresentar um painel inicial (`/dashboard`) com métricas consolidadas, gráfico semanal e uma tela de Agenda (`/agenda`) para consultas e retornos. |
| RF22 | Relatórios | O sistema deve disponibilizar Relatórios (`/relatorios`) com evolução da participação comunitária, indicadores percentuais e resumo mensal. |
| RF23 | Listagens para Certificado | O sistema deve gerar, por ação, a listagem de participantes e equipe apta a certificado. *(A definir: emissão do certificado em si ainda não confirmada.)* |
| RF24 | Configurações | O sistema deve permitir que o usuário visualize e edite seu perfil, altere a senha e configure preferências de notificações e aparência (modo escuro e layout compacto). |


### Requisitos Não Funcionais (RNF)

| ID | Categoria | Descrição do Requisito Não Funcional |
|:---:|---|---|
| RNF01 | Segurança (Criptografia) | As senhas dos usuários nunca devem ser armazenadas em texto plano, devendo ser processadas com hash criptográfico utilizando `bcryptjs`, com fator de custo (*salt rounds*) igual a `10`. |
| RNF02 | Segurança (Autenticação e Sessão) | A autenticação da API deve ser *stateless*, utilizando tokens JWT com expiração de `1h`. As rotas privadas do frontend devem verificar a presença de sessão antes de renderizar conteúdo (`ProtectedArea`) e a API deve validar o perfil do usuário em cada rota restrita (RF03). |
| RNF03 | Segurança (Configuração) | As credenciais do banco de dados e as chaves secretas de assinatura JWT devem ser gerenciadas por variáveis de ambiente (`DATABASE_URL`, `JWT_SECRET`), evitando exposição no código-fonte. |
| RNF04 | Usabilidade e Responsividade | As interfaces de entrada (Login e Cadastro) devem adaptar-se a diferentes resoluções (desktops, tablets e smartphones), com *breakpoints* de `900px`, `600px` e `380px`. |
| RNF05 | Usabilidade e Acessibilidade | Os formulários devem fornecer feedback acessível para carregamento, sucesso e erro, usando regiões `aria-live="polite"` e bloqueando submissões duplicadas (`disabled`) durante as requisições. |
| RNF06 | Integridade de Dados | O PostgreSQL deve garantir integridade referencial por chaves estrangeiras (`ON DELETE RESTRICT` / `SET NULL`) e unicidade para `cpf`, `email`, `matricula`, `numeroProntuario` e as combinações `[membroId, acaoId]` e `[participanteId, acaoId]`. |
| RNF07 | Confiabilidade e Tratamento de Erros | A API deve interceptar erros do Prisma (`P2002` → HTTP 409; `P2003` → HTTP 400; `P2014` → HTTP 409; `P2025` → HTTP 404), retornando mensagens legíveis em português. |
| RNF08 | Manutenibilidade e Padronização | O código deve usar TypeScript em modo estrito (`strict: true`) no frontend e no backend, centralizando operações CRUD repetitivas em um módulo genérico (`setupCrudRoutes`) e sanitizando strings (`trimmedStringFieldConfig`). |
| RNF09 | Evolução de Esquema | Alterações estruturais no banco devem ser versionadas em migrações SQL rastreáveis, com script automatizado de carga inicial (*seed*) para desenvolvimento e teste. |
| RNF10 | Desempenho | Telas que dependem de várias entidades relacionais devem fazer requisições concorrentes à API com `Promise.all`. |
| RNF11 | Interoperabilidade | A comunicação frontend–backend deve usar HTTP/REST com JSON e CORS habilitado no servidor Fastify. |
| RNF12 | Disponibilidade e Monitoramento | A API deve disponibilizar o endpoint `/health` retornando o status operacional do serviço. |
| RNF13 | Privacidade | Dados de menores (participantes) e de saúde (prontuário) devem ser acessíveis apenas a usuários autenticados com perfil autorizado. |
