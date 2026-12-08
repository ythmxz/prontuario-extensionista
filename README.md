# Prontuário Extensionista - NJBV

Sistema de prontuário eletrônico desenvolvido para integrar os dados das
ações extensionistas realizadas pelo
[Núcleo Jovem Bom de Vida -
NJBV](https://mlab.uesc.br/jovembomdevida/jovembomdevida.html).

- [pnpm](https://pnpm.io/) como gerenciador de pacotes;

- [Turborepo](https://turbo.build/repo) para integração de monorepo;

- [Fastify](https://fastify.dev/) para o backend;

- [Prisma](https://www.prisma.io/) para ORM, com [PostgreSQL
  17](https://www.postgresql.org/) rodando via Docker no fundo;

- [Next.js](https://nextjs.org/) para o frontend;

A documentação teórica do sistema está disponível [na pasta docs](docs/).

## Pré-requisitos

### Windows

- [Node.js](https://nodejs.org/) >= 24.16.0 LTS

- [pnpm](https://pnpm.io/installation) >= 9.x

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) com
  WSL2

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

- [Node.js](https://nodejs.org/) >= 24.16.0 LTS

- [pnpm](https://pnpm.io/installation) >= 9.x

- [Docker Engine](https://docs.docker.com/engine/install/) + [Docker
  Compose](https://docs.docker.com/compose/install/)

**Instalar pnpm:**

```bash
npm install -g pnpm
```

**Instalar Docker Engine:**

Para Ubuntu/Debian:

```bash
curl -fsSL https://get.docker.com | sh
```

Em muitas distribuições também é possível instalar o pacote diretamente
(ex.: `sudo pacman -S docker` no Arch Linux).

Por último:
```bash
sudo usermod -aG docker $USER
```

E faça logout e login para aplicar o grupo.

## Configuração inicial

**Instale as dependências**:

```bash
pnpm install
```

**Configure as variáveis de ambiente** (se já não tiver feito isso antes):

```bash
cp apps/api/.env.example apps/api/.env
```

Abra `apps/api/.env` e ajuste. Consulte o arquivo do docker compose para
saber qual o usuário, banco de dados, senha e porta para conexão com o
DB.

TODO: dá para automatizar isso um pouco para a testagem, pelo menos.

**Inicie o banco de dados**:

```bash
# iniciar o banco de dados
docker compose up -d

# verificar se ele está saudável (STATUS deve mostrar "healthy")
docker compose ps
```

**Aplique as migrações e gere o client Prisma**:

Isso deve ser feito inicialmente, e toda vez que o banco de dados for
atualizado (nem sempre todos precisam ser rodados, mas rodar todos não
irá causar problemas).

```bash
# aplicar as migrações
pnpm --filter api exec prisma migrate dev

# gerar o código do prisma para uso no backend
pnpm --filter api exec prisma generate

# atualizar os registros base requeridos pelo banco de dados
pnpm --filter api seed:base
```

## Desenvolvimento e testagem

**Para rodar**:

```bash
# rodar apenas o backend ("api")
pnpm --filter api dev

# rodar apenas o frontend ("web")
pnpm --filter web dev

# rodar todos
pnpm dev
```

**Comandos de gerenciamento geral**:

```bash
# abrir o Prisma Studio (interface visual do banco)
pnpm --filter api exec prisma studio

docker compose up -d # iniciar o banco
docker compose down # parar o banco
docker compose down -v # parar o banco e apagar TODOS os dados (até as tabelas)
docker compose logs postgres # ver os logs do banco

# caso algo pareça desatualizado (problemas de cache do Turborepo)
pnpm build --force
```
