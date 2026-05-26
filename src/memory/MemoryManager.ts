import { ConversationRepository, ConversationInfo } from "./ConversationRepository";
import { MessageRepository, MessageInfo } from "./MessageRepository";
import { v4 as uuidv4 } from "uuid";
import { redactSensitiveContent, summarizeToolObservation } from "./redaction";

export class MemoryManager {
    private static instance: MemoryManager;
    private convRepo = new ConversationRepository();
    private msgRepo = new MessageRepository();
    private retentionDays = parseInt(process.env.MEMORY_RETENTION_DAYS || "30", 10);
    private storeToolOutputs = process.env.STORE_TOOL_OUTPUTS === "true";
    private storeFullTranscripts = process.env.STORE_FULL_TRANSCRIPTS === "true";

    private constructor() {
        this.cleanupOldMessages(this.retentionDays);
    }

    public static getInstance(): MemoryManager {
        if (!MemoryManager.instance) {
            MemoryManager.instance = new MemoryManager();
        }
        return MemoryManager.instance;
    }

    public initConversation(userId: string, provider: string): string {
        const id = uuidv4();
        this.convRepo.create({ id, user_id: userId, provider });
        return id;
    }

    public getConversation(id: string): ConversationInfo | undefined {
        return this.convRepo.findById(id);
    }

    public addMessage(conversationId: string, role: "user" | "assistant" | "system" | "tool", content: string): void {
        const safeContent = this.prepareContentForStorage(role, content);
        this.msgRepo.create({ conversation_id: conversationId, role, content: safeContent });
    }

    public getContext(conversationId: string, windowSize: number): MessageInfo[] {
        return this.msgRepo.findByConversationId(conversationId, windowSize);
    }

    public cleanupOldMessages(retentionDays = this.retentionDays): void {
        if (!Number.isFinite(retentionDays) || retentionDays <= 0) {
            return;
        }
        this.msgRepo.deleteOlderThan(retentionDays);
    }

    private prepareContentForStorage(role: "user" | "assistant" | "system" | "tool", content: string): string {
        if (role === "tool" && !this.storeToolOutputs) {
            return `[Tool output omitted by STORE_TOOL_OUTPUTS=false. length=${content.length}]`;
        }

        if (!this.storeFullTranscripts && content.includes("requires_audio_reply=true")) {
            return `[Audio transcript omitted by STORE_FULL_TRANSCRIPTS=false. length=${content.length}]`;
        }

        return role === "tool"
            ? summarizeToolObservation(content)
            : redactSensitiveContent(content);
    }
}
