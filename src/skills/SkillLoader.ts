import fs from "fs";
import path from "path";
import yaml from "js-yaml";

export interface SkillMetadata {
    name: string;
    description: string;
    folder: string;
    content: string;
}

export class SkillLoader {
    public loadAll(): SkillMetadata[] {
        const skills: SkillMetadata[] = [];
        const baseDir = path.join(process.cwd(), ".agents", "skills");
        
        if (!fs.existsSync(baseDir)) {
            console.warn(`[SkillLoader] Directory not found: ${baseDir}`);
            return skills;
        }
        
        const folders = fs.readdirSync(baseDir, { withFileTypes: true });
        
        for (const folder of folders) {
            if (folder.isDirectory()) {
                const mdPath = path.join(baseDir, folder.name, "SKILL.md");
                if (fs.existsSync(mdPath)) {
                    const fileContent = fs.readFileSync(mdPath, "utf-8");
                    const parsed = this.parseFrontmatter(fileContent);
                    if (parsed) {
                        parsed.folder = folder.name;
                        skills.push(parsed);
                    }
                }
            }
        }
        
        return skills;
    }

    private parseFrontmatter(content: string): SkillMetadata | null {
        try {
            const match = content.match(/^---\r?\n([\s\S]+?)\r?\n---\r?\n([\s\S]*)$/);
            if (!match) return null;
            
            const [_, yamlStr, body] = match;
            const parsed = yaml.load(yamlStr) as any;
            
            if (!parsed || !parsed.name || !parsed.description) return null;
            
            return {
                name: parsed.name,
                description: parsed.description,
                folder: "",
                content: body.trim()
            };
        } catch (e) {
            console.error("[SkillLoader] Error parsing frontmatter:", e);
            return null;
        }
    }
}
