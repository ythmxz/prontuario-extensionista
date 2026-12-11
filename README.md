# Prontuário Extensionista - NJBV

Sistema de prontuário eletrônico desenvolvido para integrar os dados das ações extensionistas realizadas pelo [Núcleo Jovem Bom de Vida - NJBV](https://mlab.uesc.br/jovembomdevida/jovembomdevida.html).

O projeto é organizado como um monorepo e utiliza:

- [pnpm](https://pnpm.io/) como gerenciador de pacotes;
- [Turborepo](https://turbo.build/repo) para integração de monorepo;
- [Fastify](https://fastify.dev/) para o backend;
- [Prisma](https://www.prisma.io/) para ORM, com [PostgreSQL 17](https://www.postgresql.org/) rodando via Docker no fundo;
- [Next.js](https://nextjs.org/) para o frontend.

A documentação teórica do sistema está disponível [na pasta docs](docs/).

## Estrutura principal

```text
prontuario-extensionista/
├── apps/
│   ├── api/              # API Fastify, Prisma e regras de negócio
│   │   ├── prisma/       # Schema, migrations e seeds
│   │   └── src/          # Servidor, plugins e rotas
│   └── web/              # Aplicação Next.js
│       └── app/          # Páginas e rotas do frontend
├── docs/                 # Documentação teórica do sistema
├── docker-compose.yml    # Serviços de desenvolvimento, incluindo PostgreSQL
└── README.md
```

## Pré-requisitos

### Windows

- [Node.js](https://nodejs.org/) >= 24.16.0 LTS;
- [pnpm](https://pnpm.io/installation) >= 9.x;
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) com WSL2.

**Instalar WSL2** (necessário para o Docker Desktop):

```powershell
# PowerShell como Administrador
wsl --install
# Reinicie o computador após a instalação
```

**Instalar pnpm:**

```powershell
npm install -g pnpm
```

### Linux

- [Node.js](https://nodejs.org/) >= 24.16.0 LTS;
- [pnpm](https://pnpm.io/installation) >= 9.x;
- [Docker Engine](https://docs.docker.com/engine/install/) + [Docker Compose](https://docs.docker.com/compose/install/).

**Instalar pnpm:**

```bash
npm install -g pnpm
```

**Instalar Docker Engine:**

Para Ubuntu/Debian:

```bash
curl -fsSL https://get.docker.com | sh
```

Em muitas distribuições também é possível instalar o pacote diretamente (ex.: `sudo pacman -S docker` no Arch Linux).

Por último:

```bash
sudo usermod -aG docker $USER
```

E faça logout e login para aplicar o grupo.

## Configuração inicial

Execute os comandos a partir da raiz do repositório.

### 1. Instalar dependências

```bash
pnpm install
```

### 2. Configurar as variáveis de ambiente

Se ainda não existir um arquivo local, copie o modelo:

```bash
cp apps/api/.env.example apps/api/.env
```

No PowerShell do Windows, o comando equivalente é:

```powershell
Copy-Item apps/api/.env.example apps/api/.env
```

Abra `apps/api/.env` e ajuste os valores. Consulte o arquivo `docker-compose.yml` para saber qual o usuário, banco de dados, senha e porta definidos para a conexão com o PostgreSQL.

As variáveis essenciais para a API são:

```dotenv
DATABASE_URL="postgresql://USUARIO:SENHA@localhost:5432/NOME_DO_BANCO?schema=public"
JWT_SECRET="substitua-por-uma-chave-aleatoria-com-pelo-menos-32-caracteres"
```

- `DATABASE_URL` deve corresponder às credenciais, ao nome do banco e à porta do PostgreSQL que estiver em execução.
- `JWT_SECRET` é a chave usada para assinar e validar os tokens JWT. O servidor exige uma chave com, no mínimo, 32 caracteres.
- Mantenha o mesmo `JWT_SECRET` entre reinicializações da API. Se a chave mudar, tokens emitidos anteriormente deixarão de ser válidos e os usuários precisarão entrar novamente.
- Não coloque senhas reais, tokens, chaves JWT ou arquivos `.env` no Git. O `.env` é configuração local e não deve ser enviado ao repositório.
- Não compartilhe o conteúdo do `.env` em chamados, mensagens ou capturas de tela. Quando precisar mostrar uma configuração, oculte os valores secretos.

O arquivo `apps/api/prisma.config.ts` carrega as variáveis com `dotenv/config` e define a localização do schema e das migrations do Prisma. O schema fica em `apps/api/prisma/schema.prisma`.

> **TODO:** dá para automatizar isso um pouco para a testagem, pelo menos.

### 3. Iniciar o banco de dados

O fluxo padrão do projeto utiliza PostgreSQL via Docker Compose:

```bash
# iniciar o banco de dados
docker compose up -d

# verificar se ele está saudável (STATUS deve mostrar "healthy")
docker compose ps
```

Para acompanhar os logs:

```bash
docker compose logs postgres
```

Também é possível utilizar uma instalação local do PostgreSQL, desde que o serviço esteja ativo e que `DATABASE_URL` corresponda exatamente à configuração local. Nesse caso, não presuma que o usuário, senha, porta ou nome do banco sejam os mesmos do Docker Compose.

### 4. Aplicar as migrações e gerar o Prisma Client

Isso deve ser feito inicialmente e sempre que o schema/migrations do banco forem atualizados. Em desenvolvimento, utilize:

```bash
# aplicar migrations pendentes em ambiente de desenvolvimento
pnpm --filter api exec prisma migrate dev

# gerar o código do Prisma Client para uso no backend
pnpm --filter api exec prisma generate
```

Para aplicar migrations já existentes em um banco de implantação, sem criar novas migrations, utilize:

```bash
pnpm --filter api exec prisma migrate deploy
```

### 5. Popular os dados base

O projeto possui um seed base para inserir os registros de referência necessários ao sistema:

```bash
pnpm --filter api seed:base
```

A configuração do Prisma em `apps/api/prisma.config.ts` também declara o comando `tsx prisma/seed-base.ts`. Por isso, a execução equivalente pelo Prisma é:

```bash
pnpm --filter api exec prisma db seed
```

O `seed-base.ts` é descrito pelo projeto como idempotente: ele cria registros base que ainda não existem e informa os que já estavam cadastrados.

### 6. Popular dados completos de demonstração (opcional)

Além do seed base, existe `apps/api/prisma/seed.ts`, que cria um cenário completo de demonstração, incluindo usuários, departamentos, cursos, pessoas, núcleos, ações extensionistas, pacientes, participações, documentos, prontuários, atendimentos, avaliações físicas e prescrições.

Em um banco de desenvolvimento recém-criado e vazio, depois de aplicar as migrations, esse seed pode ser executado manualmente:

```bash
pnpm --filter api exec tsx prisma/seed.ts
```

**Atenção:** `seed.ts` usa operações de criação direta (`create`/`createMany`) e não deve ser considerado idempotente. Não o execute repetidamente em um banco que já contenha os dados, pois isso pode gerar registros duplicados ou erros de restrição única. O comando `prisma db seed` configurado no `prisma.config.ts` executa `seed-base.ts`, não `seed.ts`.

Quando o seed completo de demonstração é executado, as credenciais previstas no script são:

| Perfil | E-mail | Senha inicial de desenvolvimento |
|---|---|---|
| GERENTE | `admin@njbv.uesc.br` | `123456` |
| PROFESSOR | `coordenacao@njbv.uesc.br` | `123456` |
| MONITOR | `secretaria@njbv.uesc.br` | `123456` |

Essas credenciais são exclusivamente para desenvolvimento e testes locais. Não utilize essa senha em produção, não disponibilize um ambiente público com essas credenciais e altere/remova as contas demonstrativas antes de qualquer implantação real.

## Desenvolvimento e testagem

### Iniciar os servidores

O frontend e a API são processos independentes. Para desenvolvimento local, a forma mais clara de executá-los é abrir dois terminais PowerShell ou shells, ambos na raiz do projeto, e manter os dois processos abertos.

**Terminal 1 — backend (API):**

```bash
pnpm --filter api dev
```

A API utiliza, por padrão, a porta `3333`.

**Terminal 2 — frontend (web):**

```bash
pnpm --filter web dev
```

O frontend Next.js utiliza, por padrão, a porta `3000`.

Acesse:

- Frontend: <http://localhost:3000>
- API: <http://localhost:3333>
- Verificação de saúde da API: <http://localhost:3333/health>

A API também registra suas rotas sob o prefixo `/api`. No desenvolvimento local, o frontend pode utilizar o caminho `/api` como proxy para a API local. A configuração explícita de `NEXT_PUBLIC_API_URL` pode substituir esse comportamento; configure-a somente quando necessário.

**Importante:** não encerre o terminal da API enquanto estiver utilizando o frontend. Se a API for interrompida, o Next.js poderá registrar erros `ECONNREFUSED` ao tentar encaminhar as requisições para `localhost:3333`.

Também existe o comando para iniciar os serviços pelo workspace:

```bash
pnpm dev
```

Se utilizar esse comando, confirme que as variáveis de ambiente necessárias, especialmente `JWT_SECRET`, estão sendo disponibilizadas ao processo da API pelo ambiente/Turborepo. Quando houver dúvida, inicie API e frontend separadamente conforme os dois terminais acima.

### Endpoints úteis para verificar a API

- `GET /health`: verifica se o servidor está ativo e não exige autenticação.
- `POST /auth/login`: recebe as credenciais e retorna um token JWT e os dados do usuário.
- `GET /auth/info`: retorna as informações do usuário autenticado e exige token válido.
- `GET /users`: rota administrativa, restrita ao perfil GERENTE.
- `GET /pacientes` e `GET /prontuarios`: exigem autenticação.

As rotas protegidas devem receber o cabeçalho:

```http
Authorization: Bearer <TOKEN_JWT>
```

No frontend, utilize os helpers de `apps/web/app/common.tsx`, como `fetchWithAuth()` ou `getWithAuth()`, para enviar automaticamente o token armazenado em `localStorage` na chave `token`. Evite usar `fetch()` diretamente em páginas que chamam endpoints protegidos, a menos que o cabeçalho `Authorization` seja configurado explicitamente.

### Testar autenticação via PowerShell

Depois de iniciar a API, é possível testar o login e uma rota protegida diretamente no PowerShell:

```powershell
# Fazer login (exemplo com o usuário GERENTE do seed de demonstração)
$login = Invoke-RestMethod `
  -Uri "http://localhost:3333/auth/login" `
  -Method Post `
  -ContentType "application/json" `
  -Body '{"email":"admin@njbv.uesc.br","password":"123456"}'

# Preparar o cabeçalho com o token retornado
$headers = @{ Authorization = "Bearer $($login.token)" }

# Consultar pacientes usando autenticação
Invoke-RestMethod -Uri "http://localhost:3333/pacientes" -Headers $headers
```

Não publique nem envie o valor de `$login.token`. Para conferir apenas o status HTTP sem exibir dados, utilize `Invoke-WebRequest` e verifique o código de resposta.

### Hierarquia e controle de acesso (RBAC)

O sistema utiliza três perfis, organizados hierarquicamente:

```text
MONITOR < PROFESSOR < GERENTE
```

- **MONITOR:** nível básico de acesso às funcionalidades permitidas a usuários autenticados.
- **PROFESSOR:** inclui as permissões do MONITOR e acesso às operações reservadas a PROFESSOR e GERENTE.
- **GERENTE:** nível mais alto de acesso, incluindo as operações administrativas exclusivas.

Resumo das regras de autorização implementadas/revisadas:

| Recurso ou operação | MONITOR | PROFESSOR | GERENTE |
|---|---:|---:|---:|
| Leitura geral de estrutura e ações extensionistas | Sim, autenticado | Sim, autenticado | Sim, autenticado |
| Escrita em departamentos, colegiados, cursos, núcleos, linhas, tipos e locais | Não | Sim | Sim |
| Escrita em ações extensionistas | Não | Sim | Sim |
| Leitura de coordenadores, autores e membros vinculados às ações | Sim, autenticado | Sim, autenticado | Sim, autenticado |
| Alteração de coordenadores, autores e membros vinculados às ações | Não | Não | Sim |
| Leitura e alteração de participações de pacientes | Não | Sim | Sim |
| Listagem de atendimentos e profissionais | Sim, autenticado | Sim, autenticado | Sim, autenticado |
| Criação de atendimentos | Não | Sim | Sim |
| Leitura de pacientes e prontuários | Sim, autenticado | Sim, autenticado | Sim, autenticado |
| Criação de pacientes e prontuários | Não | Sim | Sim |
| Leitura de avaliações físicas e prescrições | Sim, autenticado | Sim, autenticado | Sim, autenticado |
| Escrita em avaliações físicas e prescrições | Não | Sim | Sim |
| Administração da rota `/users` | Não | Não | Sim |

A política efetiva de cada endpoint é definida pelos `preHandler`s e pelas configurações das rotas da API. Ao adicionar ou alterar uma rota, atualize também as permissões correspondentes e teste o acesso com os três perfis.

### Rotas principais do frontend

As páginas são definidas automaticamente pela estrutura do Next.js App Router em `apps/web/app/**/page.tsx`. Não é necessário cadastrar manualmente cada página em um arquivo central de rotas.

Rotas identificadas na compilação do frontend:

| Caminho | Finalidade |
|---|---|
| `/login` | Autenticação |
| `/dashboard` | Painel principal |
| `/acoes` | Listagem de ações extensionistas |
| `/acoes/novo` | Cadastro de ação |
| `/acoes/[id]/editar` | Edição de ação |
| `/agenda` | Agenda |
| `/agenda/novo` | Cadastro de evento/atendimento conforme o fluxo da aplicação |
| `/cadastro` | Cadastro |
| `/configuracoes` | Configurações |
| `/documentos` | Listagem de documentos |
| `/documentos/novo` | Cadastro de documento |
| `/equipe` | Equipe |
| `/equipe/novo` | Cadastro de equipe |
| `/equipe/novo/[id]` | Edição de registro de equipe |
| `/membros` | Listagem de membros |
| `/membros/novo` | Cadastro de membro |
| `/pacientes` | Listagem de pacientes |
| `/pacientes/novo` | Cadastro de paciente |
| `/pacientes/[id]` | Visualização de paciente |
| `/pacientes/[id]/editar` | Edição de paciente |
| `/participacoes` | Listagem de participações |
| `/participacoes/novo` | Cadastro de participação |
| `/pessoas/novo` | Cadastro de pessoa |
| `/prontuarios` | Listagem de prontuários |
| `/prontuarios/novo` | Cadastro de prontuário |
| `/relatorios` | Relatórios |
| `/home` | Página inicial alternativa |

Rotas com `[id]` são dinâmicas: substitua o marcador por um identificador real existente, por exemplo `/pacientes/1`, desde que esse registro exista.

## Builds e validações

Antes de publicar alterações, execute os builds dos dois aplicativos:

```bash
# build de produção do frontend
pnpm --filter web build

# build da API (inclui geração do Prisma Client conforme o script do pacote)
pnpm --filter api build
```

Para conferir espaços em branco e erros simples no diff do Git:

```bash
git diff --check
```

Depois de preparar arquivos para commit, confira também a versão staged:

```bash
git diff --cached --check
```

Checklist recomendado antes de abrir um Pull Request:

- [ ] API e frontend iniciam localmente.
- [ ] Login funciona para os perfis que precisam ser testados.
- [ ] Rotas protegidas rejeitam chamadas sem token (`401`).
- [ ] Restrições de perfil retornam `403` quando o usuário não possui permissão.
- [ ] Operações autorizadas retornam os status esperados.
- [ ] Páginas, formulários, botões, links e navegação foram verificados no navegador.
- [ ] `pnpm --filter web build` conclui sem erros.
- [ ] `pnpm --filter api build` conclui sem erros.
- [ ] Nenhum arquivo `.env`, token, senha real ou arquivo local indevido foi preparado para commit.

## Comandos de gerenciamento geral

```bash
# abrir o Prisma Studio (interface visual do banco)
pnpm --filter api exec prisma studio

docker compose up -d      # iniciar o banco
docker compose down       # parar o banco
docker compose down -v    # parar o banco e apagar TODOS os dados (inclusive os volumes do banco)
docker compose logs postgres  # ver os logs do banco

# caso algo pareça desatualizado (problemas de cache do Turborepo)
pnpm build --force
```

### Comandos Prisma importantes e cuidados

```bash
# visualizar o estado das migrations
pnpm --filter api exec prisma migrate status

# aplicar migrations existentes em ambiente de implantação
pnpm --filter api exec prisma migrate deploy

# aplicar mudanças do schema durante o desenvolvimento
pnpm --filter api exec prisma migrate dev

# gerar Prisma Client
pnpm --filter api exec prisma generate
```

**Comando destrutivo — utilizar somente em banco local descartável:**

```bash
pnpm --filter api exec prisma migrate reset --force
```

`migrate reset --force` apaga os dados do banco/schema, recria a estrutura e reaplica as migrations. Não utilize em produção nem em um banco que contenha dados que devam ser preservados. Depois de um reset, os seeds precisam ser executados novamente, conforme o cenário desejado.

Da mesma forma, `docker compose down -v` remove os volumes do Docker e apaga os dados persistidos pelo banco. Não execute esse comando se precisar preservar o conteúdo do banco.

## Solução de problemas comuns

### `JWT_SECRET não configurado ou possui menos de 32 caracteres`

Configure `JWT_SECRET` em `apps/api/.env` com pelo menos 32 caracteres e reinicie a API. A chave deve permanecer estável entre reinicializações para que os tokens emitidos continuem válidos.

### `401 Unauthorized`

A requisição chegou à API, mas não foi autenticada. Verifique:

1. se o usuário realizou login;
2. se o token está salvo em `localStorage` na chave `token`;
3. se a requisição envia `Authorization: Bearer <TOKEN_JWT>`;
4. se o token foi assinado com o `JWT_SECRET` atualmente utilizado pela API;
5. se o token não expirou.

No frontend, prefira `fetchWithAuth()` ou `getWithAuth()` de `apps/web/app/common.tsx` para endpoints protegidos. Se o `JWT_SECRET` for alterado, saia da conta e faça login novamente para obter um token novo.

### `403 Forbidden`

O usuário foi autenticado, mas o perfil não possui autorização para a operação solicitada. Confira as regras de RBAC da rota e teste com o perfil adequado. Não remova a proteção apenas para contornar o erro.

### `ECONNREFUSED` ao acessar a API

Verifique se o backend está em execução no terminal da API e se está escutando na porta `3333`. Mantenha os terminais do frontend e da API abertos durante o desenvolvimento. Confirme também se o proxy/URL da API está apontando para o endereço correto.

### Prisma não consegue conectar ao PostgreSQL

Confira se o container/serviço do PostgreSQL está ativo, se a porta está disponível e se `DATABASE_URL` corresponde ao usuário, senha, banco e porta reais. Não utilize automaticamente os valores de exemplo sem conferir o `docker-compose.yml` ou a instalação local.

### O cadastro informa que todos os pacientes já possuem prontuário

A tela de novo prontuário exclui da lista os pacientes que já possuem um registro na tabela de prontuários. Se a lista estiver vazia, verifique se todos os pacientes já possuem prontuário e se as requisições autenticadas de `/pacientes` e `/prontuarios` foram carregadas corretamente. Uma falha `401` não deve ser interpretada como uma lista vazia.

## Git e contribuição por Pull Request

As alterações devem ser feitas em uma branch própria, evitando commits diretamente na `main`.

Exemplo de fluxo:

```bash
# conferir a situação atual
git status --short --branch

# atualizar a referência da main antes de iniciar uma nova tarefa
git switch main
git pull origin main

# criar uma branch para a tarefa
git switch -c feature/nome-da-funcionalidade

# adicionar somente os arquivos que pertencem à alteração
git add caminho/do/arquivo

# revisar o que será incluído no commit
git diff --cached --check
git diff --cached --stat
git diff --cached

# registrar as alterações
git commit -m "feat: descreve a funcionalidade"

# publicar a branch
git push -u origin feature/nome-da-funcionalidade
```

Depois do `push`, abra o GitHub e crie um Pull Request com:

- **base:** `main`;
- **compare:** a branch de funcionalidade publicada.

Descreva o objetivo, as principais alterações e os testes realizados. Aguarde a revisão e a aprovação dos colaboradores antes de mesclar o Pull Request.

Não use `git add .` sem antes revisar `git status`: isso pode incluir arquivos locais, auxiliares de teste, arquivos gerados ou configurações que não pertencem à entrega. Nunca inclua `.env`, tokens, chaves JWT, senhas reais ou dados privados.
