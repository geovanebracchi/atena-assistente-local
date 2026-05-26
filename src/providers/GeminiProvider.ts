import { GoogleGenAI, Type, Schema } from "@google/genai";
import { IProvider, ChatMessage, LLMResponse, ToolCall } from "./IProvider";
import { BaseTool } from "../core/BaseTool";

export class GeminiProvider implements IProvider {
    private ai: GoogleGenAI;
    private model = "gemini-2.5-flash";

    constructor(apiKey: string) {
        this.ai = new GoogleGenAI({ apiKey });
    }

    public async chat(messages: ChatMessage[], tools: BaseTool[], systemPrompt?: string): Promise<LLMResponse> {
        const contents = messages.map(msg => {
            let role = "user";
            if (msg.role === "assistant") role = "model";
            
            return {
                role,
                parts: [{ text: msg.role === "tool" ? `[Tool Observation]: ${msg.content}` : msg.content }]
            };
        });

        const geminiTools = tools.map(t => ({
            functionDeclarations: [{
                name: t.name,
                description: t.description,
                parameters: {
                    type: Type.OBJECT,
                    properties: this.parseProperties(t.parameters),
                    required: Object.keys(t.parameters.properties || {})
                }
            }]
        }));

        const response = await this.ai.models.generateContent({
            model: this.model,
            contents,
            config: {
                systemInstruction: systemPrompt ? { role: "system", parts: [{ text: systemPrompt }] } : undefined,
                tools: geminiTools.length > 0 ? geminiTools : undefined,
                temperature: 0.3
            }
        });

        const textResponse = response.text || null;
        let toolCall: ToolCall | null = null;
        
        if (response.functionCalls && response.functionCalls.length > 0) {
            const call = response.functionCalls[0];
            if (call.name) {
                toolCall = {
                    name: call.name,
                    args: call.args as Record<string, any>
                };
            }
        }

        return { text: textResponse, toolCall };
    }

    private parseProperties(schema: any): Record<string, Schema> {
        const props: Record<string, Schema> = {};
        if (schema && schema.properties) {
            for (const key of Object.keys(schema.properties)) {
                props[key] = {
                    type: this.mapType(schema.properties[key].type),
                    description: schema.properties[key].description
                };
            }
        }
        return props;
    }

    private mapType(type: string): Type {
        switch (type?.toLowerCase()) {
            case "string": return Type.STRING;
            case "number": return Type.NUMBER;
            case "integer": return Type.INTEGER;
            case "boolean": return Type.BOOLEAN;
            case "array": return Type.ARRAY;
            case "object": return Type.OBJECT;
            default: return Type.STRING;
        }
    }
}
