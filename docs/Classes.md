## Diagrama de Classes

Mostra a modelagem do banco de dados definida em [schema.prisma](../apps/api/prisma/schema.prisma): **estrutura acadêmica**, **núcleos e ações extensionistas**, **usuários e vínculos de equipe**, **pessoas e pacientes** e **prontuário/atendimento clínico**.

```mermaid
classDiagram
    direction LR

    class Departamento {
        Int id
        String nome
        String sigla
    }

    class Colegiado {
        Int id
        String nome
    }

    class Curso {
        Int id
        String nome
        String sigla
        NivelCurso nivel
        Int cargaHoraria
        Int duracaoPeriodos
    }

    class Nucleo {
        Int id
        String nome
        String sigla
        String objetivo
        DateTime dataAprovacao
        String resolucaoConsepe
    }

    class LinhaAtuacao {
        Int id
        String nome
        String descricao
        String publicoFoco
    }

    class TipoAcao {
        Int id
        String nome
        String descricao
    }

    class LocalAcao {
        Int id
        String nome
        TipoLocal tipo
        String endereco
        String municipio
    }

    class AcaoExtensionista {
        Int id
        String titulo
        String descricao
        DateTime dataInicio
        DateTime dataFim
        Decimal cargaHoraria
        ModalidadeAcao modalidade
        String publicoAlvo
        StatusAcao status
        DateTime createdAt
        DateTime updatedAt
    }

    class DocumentoAcao {
        Int id
        TipoDocumento tipo
        String titulo
        String arquivoUrl
        DateTime dataUpload
    }

    class User {
        String id
        Int pessoaId
        TipoUsuario tipo
        String email
        String passwordHash
        DateTime createdAt
        DateTime updatedAt
    }

    class CoordenadorAcao {
        Int id
        String userId
        Int acaoId
    }

    class AutorAcao {
        Int id
        String userId
        Int acaoId
    }

    class MembroAcao {
        Int id
        String userId
        Int acaoId
    }

    class Pessoa {
        Int id
        String cpf
        String nome
        DateTime dataNascimento
        Sexo sexo
        String telefone
        String email
        String endereco
        String municipio
        String uf
        String matricula
        Int periodoAtual
        DateTime dataIngresso
        String vinculo
    }

    class Paciente {
        Int id
        String escolaridade
        String nomeResponsavel
        String telResponsavel
        String observacoes
    }

    class ParticipacaoAcao {
        Int id
        DateTime dataParticipacao
        FrequenciaParticipacao frequencia
        String observacoes
    }

    class Prontuario {
        Int id
        String numeroProntuario
        DateTime dataAbertura
        String tipoSanguineo
        String alergias
        String obsGerais
    }

    class Atendimento {
        Int id
        DateTime dataAtendimento
        TipoAtendimento tipoAtendimento
        String motivoConsulta
        String hipoteseDiagnostica
        String conduta
        DateTime retornoPrevisto
        DateTime createdAt
        DateTime updatedAt
    }

    class AvaliacaoFisica {
        Int id
        Decimal pesoKg
        Decimal alturaCm
        Decimal imc
        String pressaoArterial
        Int freqCardiaca
        Decimal temperatura
        Decimal saturacaoO2
    }

    class Prescricao {
        Int id
        String descricao
        DateTime validade
        String observacoes
    }

    Departamento "1" *-- "*" Colegiado
    Colegiado "1" *-- "*" Curso
    Departamento "0..1" --> "*" Nucleo
    Nucleo "1" *-- "*" LinhaAtuacao

    Departamento "0..1" --> "*" Pessoa : professores
    Curso "0..1" --> "*" Pessoa : alunos

    AcaoExtensionista "*" --> "0..1" LinhaAtuacao
    AcaoExtensionista "*" --> "1" TipoAcao
    AcaoExtensionista "*" --> "1" LocalAcao
    AcaoExtensionista "1" *-- "*" DocumentoAcao

    AcaoExtensionista "1" *-- "*" CoordenadorAcao : coordenadores
    User "1" --> "*" CoordenadorAcao : coordenacoes
    AcaoExtensionista "1" *-- "*" AutorAcao : autores
    User "1" --> "*" AutorAcao : autorias
    AcaoExtensionista "1" *-- "*" MembroAcao : membros
    User "1" --> "*" MembroAcao : membroAcoes

    User "0..1" -- "0..1" Pessoa
    Pessoa "1" -- "0..1" Paciente
    Paciente "1" --> "*" ParticipacaoAcao
    AcaoExtensionista "1" --> "*" ParticipacaoAcao

    Paciente "1" -- "0..1" Prontuario
    Prontuario "1" *-- "*" Atendimento
    Atendimento "*" --> "1" AcaoExtensionista
    Atendimento "*" --> "1" Pessoa : profissional
    Atendimento "1" *-- "0..1" AvaliacaoFisica
    Atendimento "1" *-- "*" Prescricao
```

### Descrição das Classes

| Classe | Papel no negócio |
|---|---|
| `Departamento` | Unidade acadêmica da UESC que agrupa colegiados, núcleos e pessoas vinculadas como `professores`. |
| `Colegiado` | Órgão acadêmico vinculado a um `Departamento`, responsável por um ou mais cursos. |
| `Curso` | Curso da universidade vinculado a um `Colegiado`, que agrega pessoas vinculadas como `alunos`. |
| `Nucleo` | Núcleo de extensão (ex.: NJBV), opcionalmente associado a um `Departamento`, com resolução CONSEPE e linhas de atuação. |
| `LinhaAtuacao` | Eixo temático dentro de um `Nucleo` que orienta e agrupa ações extensionistas. |
| `TipoAcao` | Classificação da ação extensionista (ex.: Projeto, Programa, Curso, Oficina, Evento, Prestação de Serviços). |
| `LocalAcao` | Local onde a ação ocorre (campus, escola, UBS, comunidade ou outro), com endereço e município. |
| `AcaoExtensionista` | Ação de extensão propriamente dita, contendo período, carga horária, modalidade, público-alvo, status, linha de atuação (opcional), tipo, local, documentos, equipe, participações e atendimentos. |
| `DocumentoAcao` | Arquivo ou registro documental anexado a uma `AcaoExtensionista` (relatórios, materiais educativos, fotos, vídeos, etc.). |
| `User` | Conta de acesso ao sistema (`id`, `email`, `passwordHash`, `tipo`), opcionalmente vinculada 1-1 a uma `Pessoa`. Um usuário pode participar de múltiplos vínculos em ações (`CoordenadorAcao`, `AutorAcao`, `MembroAcao`). |
| `CoordenadorAcao` | Entidade associativa (única por `userId` e `acaoId`) que vincula coordenadores (`User`) a uma `AcaoExtensionista` (N-1 com a ação). |
| `AutorAcao` | Entidade associativa (única por `userId` e `acaoId`) que vincula autores (`User`) a uma `AcaoExtensionista` (N-1 com a ação). |
| `MembroAcao` | Entidade associativa (única por `userId` e `acaoId`) que vincula monitores/membros (`User`) a uma `AcaoExtensionista` (N-1 com a ação). |
| `Pessoa` | Cadastro unificado de pessoa física (CPF único, dados pessoais e contato) que também concentra opcionalmente dados acadêmicos (`cursoId`, `departamentoId`, `matricula`, `periodoAtual`, `dataIngresso`, `vinculo`). Pode atuar como `profissional` em atendimentos e/ou possuir perfil de `Paciente`. |
| `Paciente` | Perfil clínico/extensionista (1-1 opcional com `Pessoa`) de quem é beneficiado pelas ações, guardando escolaridade, responsável, observações, participações e prontuário. |
| `ParticipacaoAcao` | Registro único por `(pacienteId, acaoId)` da participação e frequência de um `Paciente` em uma `AcaoExtensionista`. |
| `Prontuario` | Prontuário clínico único por `Paciente` (`numeroProntuario` único), com data de abertura, tipo sanguíneo, alergias, observações gerais e histórico de atendimentos. |
| `Atendimento` | Registro de atendimento clínico dentro de um `Prontuario`, associado a uma `AcaoExtensionista` e a uma `Pessoa` (`profissional`), podendo possuir avaliação física e prescrições. |
| `AvaliacaoFisica` | Sinais vitais e medidas antropométricas (peso, altura, IMC, pressão arterial, frequência cardíaca, temperatura e saturação de O₂) vinculados 1-1 a um `Atendimento`. |
| `Prescricao` | Orientação ou prescrição registrada em um `Atendimento`, com descrição, validade e observações. |

### Enums

| Enum | Valores e significado |
|---|---|
| `TipoUsuario` | `GERENTE`, `PROFESSOR`, `MONITOR` — perfil de acesso de `User`. |
| `Sexo` | `M`, `F`, `OUTRO` — sexo biológico/declarado de `Pessoa`. |
| `ModalidadeAcao` | `PRESENCIAL`, `REMOTO`, `HIBRIDO` — modalidade de realização de `AcaoExtensionista`. |
| `StatusAcao` | `PLANEJADA`, `EM_ANDAMENTO`, `CONCLUIDA`, `CANCELADA` — situação atual de `AcaoExtensionista`. |
| `TipoLocal` | `ESCOLA`, `UBS`, `CAMPUS`, `COMUNIDADE`, `OUTRO` — categoria de `LocalAcao`. |
| `TipoDocumento` | `RELATORIO`, `MATERIAL_EDUCATIVO`, `FOTO`, `VIDEO`, `OUTRO` — tipo de arquivo em `DocumentoAcao`. |
| `FrequenciaParticipacao` | `PRESENTE`, `AUSENTE`, `JUSTIFICADO` — status de presença em `ParticipacaoAcao`. |
| `TipoAtendimento` | `CONSULTA`, `TRIAGEM`, `ORIENTACAO`, `ACOMPANHAMENTO`, `OUTRO` — natureza de `Atendimento`. |
| `NivelCurso` | `GRADUACAO`, `ESPECIALIZACAO`, `MESTRADO`, `DOUTORADO`, `OUTRO` — nível acadêmico de `Curso`. |
