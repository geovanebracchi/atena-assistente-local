import { IProvider } from "../providers/IProvider";
import { SkillMetadata } from "./SkillLoader";

export class SkillRouter {
    constructor(private provider: IProvider) {}

    public async getRoute(userIntent: string, availableSkills: SkillMetadata[]): Promise<string | null> {
        if (availableSkills.length === 0) return null;

        const skillList = availableSkills.map(s => `- ${s.name}: ${s.description}`).join("\n");
        const prompt = `You are a Skill Router. Based on the user's intent, select the most appropriate skill name from the list below. 
If no skill matches, return null. 
Reply ONLY with a valid JSON strictly following this schema: {"skillName": "name_here" | null}
User Intent: ${userIntent}
Available Skills:
${skillList}`;

        const response = await this.provider.chat([{ role: "user", content: prompt }], []);
        try {
            let text = response.text || "{}";
            text = text.replace(/```json\n/g, "").replace(/```/g, "").trim();
            const result = JSON.parse(text);
            return result.skillName || null;
        } catch (e) {
            console.error("[SkillRouter] Failed to parse router response:", e);
            return null;
        }
    }
}
