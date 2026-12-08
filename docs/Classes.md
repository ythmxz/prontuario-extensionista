## Diagrama de Classes

Mostra as partes principais do negócio: **projetos e ações de extensão**, **equipes**, **público beneficiado (frequência e autorização)** e **prontuário/atendimento**.

```mermaid
classDiagram
    direction LR

    class User {
        nome
        email
        senha
        perfil
    }

    class Pessoa {
        cpf
        nome
        dataNascimento
        contato
    }
    class Professor {
        matricula
    }
    class Monitor {
        matricula
    }
    class Participante {
        serie
    }

    class Escola {
        nome
        cidade
    }

    class Projeto {
        titulo
        resumo
        tipo
        dataInicio
        dataFim
        status
    }
    class Acao {
        titulo
        dataInicio
        dataFim
        modalidade
        status
        resumo
        introducao
        objetivos
        metodologia
        resultadosEsperados
        resultados
        exigeAutorizacao
    }
    class EquipeAcao {
        papel
        dataEntrada
        horasDedicadas
    }
    class Participacao {
        data
        estado
    }
    class Autorizacao {
        entregue
        dataEntrega
    }
    class Documento {
        titulo
        tipo
        url
    }
    class TipoAcao
    class LocalAcao {
        nome
        tipo
    }

    class Prontuario {
        numero
        dataAbertura
        tipoSanguineo
        alergias
    }
    class Atendimento {
        tipo
        motivo
        hipotese
        conduta
        retornoPrevisto
    }
    class AvaliacaoFisica {
        peso
        altura
        imc
    }
    class Prescricao {
        descricao
        validade
    }

    Pessoa <|-- Professor
    Pessoa <|-- Monitor
    Pessoa <|-- Participante

    User "0..1" --> "1" Pessoa : é

    Professor "1" --> "*" Projeto : coordena
    Projeto "1" *-- "*" Acao : possui
    Professor "1" --> "*" Acao : coordena

    Acao "1" *-- "*" EquipeAcao
    EquipeAcao "*" --> "1" Pessoa : membro
    Acao "*" --> "1" TipoAcao
    Acao "*" --> "1" LocalAcao
    Acao "1" *-- "*" Documento

    Participante "*" --> "0..1" Escola
    Participante "1" --> "*" Participacao
    Acao "1" --> "*" Participacao
    Participacao "1" --> "0..1" Autorizacao

    Participante "1" -- "1" Prontuario
    Prontuario "1" *-- "*" Atendimento
    Atendimento "*" --> "1" Acao
    Atendimento "*" --> "1" Monitor : profissional
    Atendimento "1" *-- "0..1" AvaliacaoFisica
    Atendimento "1" *-- "*" Prescricao
```

### Leitura rápida

| Classe | Papel no negócio |
|---|---|
| `Pessoa` | Uma pessoa mencionada pelo sistema. Pode ser um usuário, ou alguém do público. |
| `User` (espec. `Pessoa`) | Quem acessa o sistema, podendo um dos vários tipos em `TipoUsuario`. |
| `Curso`, `Colegiado`, `Departamento` | Informações de cursos da UESC aos qual o projeto está vinculado. |

| `Projeto` | Projeto de extensão, **com prazo** (~24 meses) ou de **ação continuada** (sem `dataFim`). |
| `Acao` | Atividade curta dentro de um projeto, com coordenador e equipe próprios (`EquipeAcao`) e descrição no formato de proposta. |
| `Participacao` / `Autorizacao` | Lista de presença por ação e controle de entrega da autorização dos responsáveis. |
| `Escola` | Origem dos participantes; a `serie` fica no participante para facilitar a seleção. |
| `Prontuario` → `Atendimento` → `AvaliacaoFisica` / `Prescricao` | Núcleo clínico, ligado ao participante e à ação em que ocorreu o atendimento. |

| Enum | Significado |
|---|---|
| `TipoUsuario` | Tipo do usuário: Gerente, Professor ou Monitor. O público **não** é um usuário. |
| `Sexo` | Masculino, Feminino ou Outro. |
| `ModalidadeAcao` | Modalidade da ação: Presencial, Remoto ou Híbrido. |
| `StatusAcao` | Status da ação extensionista. |
| `TipoLocal` | Tipo do local onde a ação extensionista é realizada. |
