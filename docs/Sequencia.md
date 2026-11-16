## Diagramas de sequência

### Autenticação de Usuário

```mermaid

sequenceDiagram
    actor Usuario as Usuário
    participant Interface as Interface Web
    participant Sistema as Sistema
    participant Banco as Banco de Dados

    Usuario->>Interface: Informa e-mail e senha
    Interface->>Interface: Verifica preenchimento dos campos
    Interface->>Sistema: Solicita autenticação
    Sistema->>Banco: Consulta cadastro do usuário pelo e-mail
    Banco-->>Sistema: Retorna dados do usuário
    Sistema->>Sistema: Valida existência do usuário e correspondência da senha

    alt Credenciais válidas
        Sistema-->>Interface: Confirma acesso e inicia sessão autenticada
        Interface->>Interface: Registra sessão ativa no navegador
        Interface-->>Usuario: Redireciona para o painel principal
    else Credenciais inválidas
        Sistema-->>Interface: Recusa acesso por credenciais inválidas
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

    Usuario->>Interface: Preenche dados cadastrais e senha
    Interface->>Interface: Verifica campos obrigatórios e confirmação de senha
    Interface->>Sistema: Solicita criação da conta
    Sistema->>Sistema: Protege a senha do usuário
    Sistema->>Banco: Salva novo registro de usuário

    alt Cadastro realizado
        Banco-->>Sistema: Confirma gravação
        Sistema-->>Interface: Confirma criação da conta
        Interface-->>Usuario: Exibe mensagem de sucesso e limpa formulário
    else E-mail ou CPF já existente
        Banco-->>Sistema: Informa conflito de duplicidade
        Sistema-->>Interface: Retorna aviso de usuário já cadastrado
        Interface-->>Usuario: Exibe mensagem de erro
    end

```

### Cadastro de Ação Extensionista

```mermaid

sequenceDiagram
    actor Usuario as Usuário
    participant Interface as Interface Web
    participant Sistema as Sistema
    participant Banco as Banco de Dados

    Usuario->>Interface: Informa dados da ação (título, tipo, local, linha, datas, carga horária, modalidade, público e status)
    Interface->>Interface: Valida campos obrigatórios
    Interface->>Sistema: Solicita cadastro da ação extensionista
    Sistema->>Banco: Verifica vínculos de tipo, local e linha de atuação e salva a ação

    alt Dados válidos
        Banco-->>Sistema: Confirma criação da ação
        Sistema-->>Interface: Retorna confirmação do cadastro
        Interface-->>Usuario: Exibe mensagem de sucesso e redireciona para a lista de ações
    else Dados inválidos ou vínculo inexistente
        Banco-->>Sistema: Informa falha de integridade
        Sistema-->>Interface: Retorna motivo do erro
        Interface-->>Usuario: Exibe mensagem de erro
    end

```

### Atendimento Clínico e Registro no Prontuário

```mermaid

sequenceDiagram
    actor Profissional as Profissional de Saúde / Equipe
    participant Interface as Interface Web
    participant Sistema as Sistema
    participant Banco as Banco de Dados

    Profissional->>Interface: Inicia atendimento para um participante
    Interface->>Sistema: Consulta prontuário do participante
    Sistema->>Banco: Busca prontuário vinculado ao participante

    alt Participante sem prontuário
        Banco-->>Sistema: Informa inexistência de prontuário
        Profissional->>Interface: Informa dados iniciais (tipo sanguíneo, alergias, observações)
        Interface->>Sistema: Solicita abertura de prontuário
        Sistema->>Banco: Cria prontuário único para o participante
        Banco-->>Sistema: Retorna prontuário criado
    else Prontuário existente
        Banco-->>Sistema: Retorna histórico do prontuário
    end

    Profissional->>Interface: Registra dados do atendimento (ação, tipo, motivo, hipótese, conduta e retorno)
    Interface->>Sistema: Solicita gravação do atendimento
    Sistema->>Banco: Salva atendimento vinculado ao prontuário e à ação
    Banco-->>Sistema: Confirma registro do atendimento

    opt Com avaliação física
        Profissional->>Interface: Informa medidas antropométricas e sinais vitais
        Interface->>Sistema: Solicita registro da avaliação física
        Sistema->>Banco: Salva avaliação vinculada ao atendimento
        Banco-->>Sistema: Confirma gravação
    end

    opt Com prescrição ou orientação
        Profissional->>Interface: Informa descrição, validade e observações da prescrição
        Interface->>Sistema: Solicita emissão da prescrição
        Sistema->>Banco: Salva prescrição vinculada ao atendimento
        Banco-->>Sistema: Confirma gravação
    end

    Sistema-->>Interface: Confirma conclusão do atendimento
    Interface-->>Profissional: Exibe resumo atualizado do prontuário

```
