---
name: telegram-audio-handler
description: Explica como o agente deve formatar e tratar as respostas caso o usuário tenha enviado uma mensagem de voz ou áudio, identificável pela flag requires_audio_reply=true.
---

# Telegram Audio Handler Skill

Sempre que o texto da mensagem recebida contiver a instrução `[SYSTEM_INSTRUCTION: requires_audio_reply=true]`, isso significa que o usuário enviou uma mensagem de voz pelo Telegram e aquela mensagem foi transcrita automaticamente.

O usuário que envia áudio espera e deseja uma **resposta em áudio** de volta. 

## Como você deve agir e formatar sua resposta:

1. **Prefixo Obrigatório**: Inicie a sua resposta estritamente com a tag `[AUDIO_REPLY]`. Isso informará ao `OutputHandler` do sistema para capturar sua resposta de texto, convertê-la para voz sintetizada e enviá-la como um áudio para o usuário. 
2. **Linguagem Conversacional**: Como a sua resposta será falada, escreva-a de uma forma foneticamente agradável e conversacional. Use pontuação correta para as pausas na fala.
3. **Sem Formatação Complexa**: Evite usar blocos de código densos (\`\`\`), tabelas Markdown ou listas aninhadas muito compridas, pois isso não traduz bem para áudio.
4. **Sem Emojis em excesso**: O sistema de TTS pode ler o nome do emoji no meio da frase, quebrando a imersão. Minere o uso de emojis.

**Exemplo de Resposta Válida:**
```text
[AUDIO_REPLY]
Olá! Entendi perfeitamente o que você precisa. Vou começar a construir o script agora mesmo. Estarei formatando os testes unitários logo após o almoço.
```

## Como NÃO agir:
```text
[AUDIO_REPLY]
Aqui está a documentação do projeto:
# Título
## Subtítulo
\`\`\`typescript
const a = 1;
\`\`\`
```
(Isso gerará um áudio péssimo. Se precisar enviar código, apenas alerte o usuário faladamente que irá enviar o restante do código separadamente em texto).
