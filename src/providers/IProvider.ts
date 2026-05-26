import { BaseTool } from "../core/BaseTool";

export interface ChatMessage {
    role: "user" | "assistant" | "system" | "tool";
    content: string;
}

export interface ToolCall {
    name: string;
    args: Record<string, any>;
}

export interface LLMResponse {
    text: string | null;
    toolCall: ToolCall | null;
}

export interface IProvider {
    chat(messages: ChatMessage[], tools: BaseTool[], systemPrompt?: string): Promise<LLMResponse>;
}
