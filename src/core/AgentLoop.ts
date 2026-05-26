import { IProvider, ChatMessage, ToolCall } from "../providers/IProvider";
import { ToolRegistry } from "./ToolRegistry";
import { MemoryManager } from "../memory/MemoryManager";

export class AgentLoop {
    private maxIterations: number;

    constructor(
        private provider: IProvider,
        private registry: ToolRegistry,
        private memoryManager: MemoryManager
    ) {
        this.maxIterations = parseInt(process.env.MAX_ITERATIONS || "5", 10);
    }

    public async run(conversationId: string, systemPrompt?: string, currentUserMessage?: string): Promise<string> {
        let iterations = 0;
        const transientMessages: ChatMessage[] = currentUserMessage
            ? [{ role: "user", content: currentUserMessage }]
            : [];
        
        while (iterations < this.maxIterations) {
            iterations++;
            
            const windowSize = parseInt(process.env.MEMORY_WINDOW_SIZE || "20", 10);
            const rawMessages = this.memoryManager.getContext(conversationId, windowSize);
            
            const messages: ChatMessage[] = rawMessages.map(m => ({
                role: m.role,
                content: m.content
            })).concat(transientMessages);
            
            const tools = this.registry.getAllTools();
            console.log(`[AgentLoop] Iteration ${iterations}. Prompting Provider...`);
            
            const response = await this.provider.chat(messages, tools, systemPrompt);
            
            if (response.toolCall) {
                const call = response.toolCall;
                console.log(`[AgentLoop] Provider requested Tool: ${call.name}`);
                
                this.memoryManager.addMessage(conversationId, "assistant", `[Thought: I need to call ${call.name} with redacted args]`);
                
                const result = await this.registry.executeTool(call.name, call.args);
                console.log(`[AgentLoop] Tool executed. Observation length: ${result.length}`);
                
                this.memoryManager.addMessage(conversationId, "tool", result);
                transientMessages.push({ role: "tool", content: result });
            } else if (response.text) {
                console.log(`[AgentLoop] Final response reached.`);
                return response.text;
            } else {
                return "Agent failed to generate a response (no text or tool call).";
            }
        }
        
        return "Desculpe, desisti ou deu timeout no processamento pois falhei nas chamadas em MAX iteracoes.";
    }
}
