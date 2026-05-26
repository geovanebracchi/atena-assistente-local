import { db } from "./database";

export interface MessageInfo {
    id?: number;
    conversation_id: string;
    role: "user" | "assistant" | "system" | "tool";
    content: string;
}

export class MessageRepository {
    public create(message: MessageInfo): void {
        const stmt = db.prepare("INSERT INTO messages (conversation_id, role, content) VALUES (?, ?, ?)");
        stmt.run(message.conversation_id, message.role, message.content);
    }

    public findByConversationId(conversationId: string, limit: number): MessageInfo[] {
        const stmt = db.prepare(`
            SELECT * FROM (
                SELECT * FROM messages 
                WHERE conversation_id = ? 
                ORDER BY created_at DESC 
                LIMIT ?
            ) ORDER BY created_at ASC
        `);
        return stmt.all(conversationId, limit) as MessageInfo[];
    }

    public deleteOlderThan(retentionDays: number): void {
        const stmt = db.prepare("DELETE FROM messages WHERE created_at < datetime('now', ?)");
        stmt.run(`-${retentionDays} days`);
    }
}
