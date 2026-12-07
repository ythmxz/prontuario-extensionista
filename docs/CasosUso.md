## Casos de Uso

```mermaid
flowchart LR
    %% Atores
    Ge(["Gerente"])
    Pr(["Professor"])
    Mo(["Monitor"])

    Ge -.->|generalização| Pr
    Pr -.->|generalização| Mo

    subgraph Sistema ["Prontuário Extensionista - NJBV / UESC"]
        direction TB

        subgraph SubAuth ["Acesso e Configurações"]
            UC01(["UC01: Realizar Login (E-mail/Senha)"])
            UC02(["UC02: Criar Conta"])
            UC03(["UC03: Gerenciar Perfil e Preferências"])
        end

        subgraph SubAcad ["Estrutura Acadêmica e Institucional"]
            UC04(["UC04: Gerenciar Departamentos, Colegiados e Cursos"])
            UC05(["UC05: Gerenciar Núcleos e Linhas de Atuação"])
            UC06(["UC06: Gerenciar Tipos e Locais de Ação"])
            UC07(["UC07: Gerenciar Alunos e Professores"])
        end

        subgraph SubExt ["Gestão de Ações Extensionistas"]
            UC08(["UC08: Cadastrar Pessoa (Base Única)"])
            UC09(["UC09: Gerenciar Membros da Equipe"])
            UC10(["UC10: Cadastrar Ações Extensionistas"])
            UC21(["UC10: Consultar Ações Extensionistas"])
            UC11(["UC11: Vincular Membro à Equipe da Ação"])
            UC12(["UC12: Registrar Participação e Frequência"])
            UC13(["UC13: Anexar e Consultar Documentos da Ação"])
        end

        subgraph SubClin ["Prontuário e Atendimento Clínico"]
            UC14(["UC14: Consultar Prontuário"])
            UC15(["UC15: Registrar Atendimento Clínico"])
            UC16(["UC16: Registrar Avaliação Física e IMC"])
            UC17(["UC17: Emitir Prescrição"])
        end

        subgraph SubGest ["Monitoramento e Relatórios"]
            UC18(["UC18: Visualizar Dashboard de Indicadores"])
            UC19(["UC19: Consultar Agenda de Atendimentos"])
            UC20(["UC20: Emitir Relatórios de Impacto Comunitário"])
        end
    end

    Mo --> UC01
    Mo --> UC02
    Mo --> UC03
    Ge --> UC04
    Ge --> UC05
    Ge --> UC06
    Ge --> UC07
    Ge --> UC08
    Ge --> UC09
    Ge --> UC10
    Ge --> UC11
    Pr --> UC12
    Pr --> UC13
    Pr --> UC18
    Pr --> UC19
    Pr --> UC20
    Pr --> UC21
    Mo --> UC14
    Mo --> UC15
    Mo --> UC16
    Mo --> UC17

    %% Inclusões e Extensões
    UC09 -.->|"&lt;&lt;include&gt;&gt;"| UC08
    UC11 -.->|"&lt;&lt;include&gt;&gt;"| UC09
    UC11 -.->|"&lt;&lt;include&gt;&gt;"| UC10
    UC15 -.->|"&lt;&lt;include&gt;&gt;"| UC14
    UC16 -.->|"&lt;&lt;extend&gt;&gt;"| UC15
    UC17 -.->|"&lt;&lt;extend&gt;&gt;"| UC15
```
