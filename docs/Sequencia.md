## Diagramas de sequência

### Autenticação de Usuário

```mermaid
sequenceDiagram
    actor Usuario as Usuário
    participant Interface as Interface Web
    participant Sistema as Sistema
    participant Banco as Banco de Dados

    Usuario->>Interface: Informa e-mail e senha
    Interface->>Sistema: Solicita autenticação
    Sistema->>Banco: Busca usuário pelo e-mail
    Banco-->>Sistema: Retorna dados do usuário

    alt Credenciais válidas
        Sistema-->>Interface: Retorna token e perfil
        Interface-->>Usuario: Redireciona para o painel
    else Credenciais inválidas
        Sistema-->>Interface: Recusa o acesso
        Interface-->>Usuario: Exibe mensagem de erro
    end
```

### Cadastro de Novo Usuário

```mermaid
sequenceDiagram
    actor Usuario as Usuário
    participant Interface as Interface Web
    participant Sistema as Sistema
    participant Banco as Banco de Dados

    Usuario->>Interface: Preenche dados, perfil e senha
    Interface->>Sistema: Solicita criação da conta
    Sistema->>Banco: Salva usuário (senha protegida)

    alt Cadastro realizado
        Banco-->>Sistema: Confirma gravação
        Sistema-->>Interface: Confirma criação
        Interface-->>Usuario: Exibe mensagem de sucesso
    else E-mail ou CPF já existente
        Banco-->>Sistema: Informa duplicidade
        Sistema-->>Interface: Retorna aviso de erro
        Interface-->>Usuario: Exibe mensagem de erro
    end
```

### Cadastro de Projeto de Extensão

```mermaid
sequenceDiagram
    actor Gerente
    participant Interface as Interface Web
    participant Sistema as Sistema
    participant Banco as Banco de Dados

    Gerente->>Interface: Informa título, coordenador, tipo (com prazo ou continuada) e datas
    Interface->>Sistema: Solicita cadastro do projeto
    Sistema->>Banco: Salva projeto

    alt Dados válidos
        Banco-->>Sistema: Confirma gravação
        Sistema-->>Interface: Confirma cadastro
        Interface-->>Gerente: Exibe sucesso e lista de projetos
    else Dados inválidos
        Banco-->>Sistema: Informa falha
        Sistema-->>Interface: Retorna motivo do erro
        Interface-->>Gerente: Exibe mensagem de erro
    end
```

### Cadastro de Ação Extensionista

```mermaid
sequenceDiagram
    actor Professor
    participant Interface as Interface Web
    participant Sistema as Sistema
    participant Banco as Banco de Dados

    Professor->>Interface: Escolhe o projeto e informa dados da ação, coordenador e descrição
    Interface->>Sistema: Solicita cadastro da ação
    Sistema->>Banco: Verifica projeto coordenado e salva a ação

    alt Dados válidos
        Banco-->>Sistema: Confirma gravação
        Sistema-->>Interface: Confirma cadastro
        Interface-->>Professor: Exibe sucesso e lista de ações
    else Dados inválidos ou projeto não permitido
        Banco-->>Sistema: Informa falha
        Sistema-->>Interface: Retorna motivo do erro
        Interface-->>Professor: Exibe mensagem de erro
    end

    opt Montar equipe da ação
        Professor->>Interface: Seleciona membros e papéis
        Interface->>Sistema: Solicita vínculo da equipe
        Sistema->>Banco: Salva equipe da ação
        Banco-->>Sistema: Confirma gravação
    end
```

### Frequência e Autorização dos Responsáveis

```mermaid
sequenceDiagram
    actor Monitor
    participant Interface as Interface Web
    participant Sistema as Sistema
    participant Banco as Banco de Dados

    Monitor->>Interface: Abre a lista de participantes da ação
    Interface->>Sistema: Solicita participantes (filtro por escola e série)
    Sistema->>Banco: Busca participantes da ação
    Banco-->>Sistema: Retorna participantes
    Sistema-->>Interface: Exibe lista

    Monitor->>Interface: Marca presença e entrega da autorização
    Interface->>Sistema: Solicita gravação
    Sistema->>Banco: Salva frequência e autorização
    Banco-->>Sistema: Confirma gravação
    Interface-->>Monitor: Exibe lista atualizada
```

### Atendimento Clínico e Registro no Prontuário

```mermaid
sequenceDiagram
    actor Profissional as Profissional (Monitor)
    participant Interface as Interface Web
    participant Sistema as Sistema
    participant Banco as Banco de Dados

    Profissional->>Interface: Inicia atendimento de um participante
    Interface->>Sistema: Consulta prontuário
    Sistema->>Banco: Busca prontuário do participante

    alt Sem prontuário
        Sistema->>Banco: Cria prontuário
    else Prontuário existente
        Banco-->>Sistema: Retorna histórico
    end

    Profissional->>Interface: Registra motivo, hipótese, conduta e retorno
    Interface->>Sistema: Solicita gravação do atendimento
    Sistema->>Banco: Salva atendimento vinculado ao prontuário e à ação
    Banco-->>Sistema: Confirma gravação

    opt Avaliação física
        Profissional->>Interface: Informa medidas e sinais vitais
        Interface->>Sistema: Solicita registro
        Sistema->>Banco: Salva avaliação do atendimento
    end

    opt Prescrição
        Profissional->>Interface: Informa descrição e validade
        Interface->>Sistema: Solicita emissão
        Sistema->>Banco: Salva prescrição do atendimento
    end

    Sistema-->>Interface: Confirma conclusão
    Interface-->>Profissional: Exibe resumo do prontuário
```
