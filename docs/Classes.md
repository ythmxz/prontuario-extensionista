## Diagrama de Classes

Clarificação da modelagem definida em [schema.prisma](../apps/api/prisma/schema.prisma).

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
| `TipoAcao` | Classificação da ação extensionista (ex.: Curso, Oficina, Evento, Prestação de Serviços). |
| `LocalAcao` | Local onde a ação ocorre (ex.: campus, escola), com endereço e município. |
| `AcaoExtensionista` | Ação de extensão propriamente dita. |
| `DocumentoAcao` | documento anexado a uma ação (relatórios, materiais educativos, fotos, vídeos, etc.). |
| `User` | Conta de acesso ao sistema, associada a uma `Pessoa`. Um usuário pode participar de múltiplos vínculos em ações (`CoordenadorAcao`, `AutorAcao`, `MembroAcao`). |
| `CoordenadorAcao` | Entidade associativa que vincula coordenadores (`User`) a uma ação. |
| `AutorAcao` | Entidade associativa que vincula autores a uma ação. |
| `MembroAcao` | Entidade associativa que vincula membros (monitores) a uma ação. |
| `Pessoa` | Cadastro unificado de pessoa física (CPF único, dados pessoais e contato) que também concentra opcionalmente dados acadêmicos. Pode atuar como profissional, coordenador, gerente ou paciente. |
| `Paciente` | Perfil clínico/extensionista de quem é beneficiado pelas ações, guardando escolaridade, responsável, observações, participações e prontuário. |
| `ParticipacaoAcao` | Registro único da participação e frequência de um paciente em uma ação. |
| `Prontuario` | Prontuário clínico único por paciente, com data de abertura, tipo sanguíneo, alergias, observações gerais e histórico de atendimentos. |
| `Atendimento` | Registro de atendimento clínico dentro de um prontuario, associado a uma ação e a uma pessoa, podendo possuir avaliação física e prescrições. |
| `AvaliacaoFisica` | Sinais vitais e medidas antropométricas em um
atendimento. |
| `Prescricao` | Orientação ou prescrição registrada em um atendimento, com descrição, validade e observações. |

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
