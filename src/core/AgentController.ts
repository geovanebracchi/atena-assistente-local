import { MemoryManager } from "../memory/MemoryManager";
import { SkillLoader } from "../skills/SkillLoader";
import { SkillRouter } from "../skills/SkillRouter";
import { SkillExecutor } from "../skills/SkillExecutor";
import { TelegramOutputHandler } from "../telegram/TelegramOutputHandler";
import { Context } from "grammy";
import { ProviderFactory } from "../providers/ProviderFactory";
import { ToolRegistry } from "./ToolRegistry";
import { AgentLoop } from "./AgentLoop";
import { CreateFolderTool } from "../tools/CreateFolderTool";
import { WriteFileTool } from "../tools/WriteFileTool";
import { ReadFileTool } from "../tools/ReadFileTool";
import { ListDirTool } from "../tools/ListDirTool";

function getSafeErrorMeta(error: unknown): string {
    if (!error || typeof error !== "object") {
        return `type=${typeof error}`;
    }

    const err = error as { code?: unknown; status?: unknown; name?: unknown };
    const parts = [`type=${typeof err.name === "string" ? err.name : "Error"}`];
    if (typeof err.code === "string" || typeof err.code === "number") {
        parts.push(`code=${err.code}`);
    }
    if (typeof err.status === "string" || typeof err.status === "number") {
        parts.push(`status=${err.status}`);
    }
    return parts.join(", ");
}

export class AgentController {
    private memoryManager = MemoryManager.getInstance();
    private skillLoader = new SkillLoader();
    private outputHandler = new TelegramOutputHandler();
    private provider = ProviderFactory.createProvider(process.env.LLM_PROVIDER || "gemini");
    private registry = (() => {
        const r = new ToolRegistry();
        r.register(new CreateFolderTool());
        r.register(new WriteFileTool());
        r.register(new ReadFileTool());
        r.register(new ListDirTool());
        return r;
    })();
    private loop = new AgentLoop(this.provider, this.registry, this.memoryManager);
    private router = new SkillRouter(this.provider);
    private executor = new SkillExecutor(this.loop);

    public async handleMessage(ctx: Context, userId: string, text: string) {
        await ctx.replyWithChatAction("typing");

        const conversationId = ctx.chat?.id.toString() || userId;
        
        if (!this.memoryManager.getConversation(conversationId)) {
            // Bypass to set explicit ID
            (this.memoryManager as any).convRepo.create({ 
                id: conversationId, 
                user_id: userId, 
                provider: process.env.LLM_PROVIDER || "gemini" 
            });
        }

        this.memoryManager.addMessage(conversationId, "user", text);

        const skills = this.skillLoader.loadAll();
        const routedSkillName = await this.router.getRoute(text, skills);
        
        const selectedSkill = skills.find(s => s.name === routedSkillName) || null;
        if (selectedSkill) {
            console.log(`[AgentController] Routed to Skill: ${selectedSkill.name}`);
        } else {
            console.log(`[AgentController] No specific skill matched. Using fallback logic.`);
        }

        try {
            const currentUserMessage = text.includes("requires_audio_reply=true") && process.env.STORE_FULL_TRANSCRIPTS !== "true"
                ? text
                : undefined;
            const finalResponse = await this.executor.execute(conversationId, selectedSkill, currentUserMessage);
            
            this.memoryManager.addMessage(conversationId, "assistant", finalResponse);

            console.log(`[ATENA] Final response generated. length=${finalResponse.length}`);

            await this.outputHandler.send(ctx, finalResponse);
        } catch (e: any) {
            console.error(`[AgentController] Message handling failed. ${getSafeErrorMeta(e)}`);
            await this.outputHandler.send(ctx, "Internal Error: request failed.");
        }
    }
}
