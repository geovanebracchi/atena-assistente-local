import { AgentLoop } from "../core/AgentLoop";
import { SkillMetadata } from "./SkillLoader";

export class SkillExecutor {
    constructor(private agentLoop: AgentLoop) {}

    public async execute(conversationId: string, skill: SkillMetadata | null, currentUserMessage?: string): Promise<string> {
        let systemPrompt: string | undefined = undefined;
        
        if (skill) {
            systemPrompt = `You are SandecoClaw, an AI assistant. You have loaded the skill: ${skill.name}.\n\nInstructions:\n${skill.content}`;
        }
        
        return await this.agentLoop.run(conversationId, systemPrompt, currentUserMessage);
    }
}
