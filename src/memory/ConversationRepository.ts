import { db } from "./database";

export interface ConversationInfo {
    id: string;
    user_id: string;
    provider: string;
}

export class ConversationRepository {
    public create(conversation: ConversationInfo): void {
        const stmt = db.prepare("INSERT INTO conversations (id, user_id, provider) VALUES (?, ?, ?)");
        stmt.run(conversation.id, conversation.user_id, conversation.provider);
    }

    public findById(id: string): ConversationInfo | undefined {
        const stmt = db.prepare("SELECT * FROM conversations WHERE id = ?");
        return stmt.get(id) as ConversationInfo | undefined;
    }
}
