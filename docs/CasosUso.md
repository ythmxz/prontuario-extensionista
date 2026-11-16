## Casos de Uso

```mermaid
flowchart LR
    %% Atores
    Op(["Administrador"])
    Prof(["Profissional"])

    Prof -.->|generalização| Op

    subgraph Sistema ["Sistema Prontuário Extensionista — NJBV / UESC"]
        direction TB

        subgraph SubAuth ["Acesso e Configurações"]
            UC01(["UC01: Realizar Login (E-mail/Senha)"])
            UC02(["UC02: Criar Conta de Usuário"])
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

    %% Relações Operador
    Prof  --> UC01
    Prof  --> UC02
    Prof --> UC03
    Op --> UC04
    Op --> UC05
    Op --> UC06
    Op --> UC07
    Op --> UC08
    Op --> UC09
    Op --> UC10
    Op --> UC11
    Prof --> UC12
    Prof --> UC13
    Prof --> UC18
    Prof --> UC19
    Prof --> UC20
    Prof --> UC21

    %% Relações Profissional
    Prof --> UC14
    Prof --> UC15
    Prof --> UC16
    Prof --> UC17

    %% Inclusões e Extensões
    UC09 -.->|"&lt;&lt;include&gt;&gt;"| UC08
    UC11 -.->|"&lt;&lt;include&gt;&gt;"| UC09
    UC11 -.->|"&lt;&lt;include&gt;&gt;"| UC10
    UC15 -.->|"&lt;&lt;include&gt;&gt;"| UC14
    UC16 -.->|"&lt;&lt;extend&gt;&gt;"| UC15
    UC17 -.->|"&lt;&lt;extend&gt;&gt;"| UC15
```
