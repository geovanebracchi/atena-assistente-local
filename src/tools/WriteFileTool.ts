import { BaseTool } from "../core/BaseTool";
import fs from "fs";
import path from "path";
import { resolveSafeWorkspacePath, toWorkspaceRelativePath } from "./pathSecurity";

export class WriteFileTool extends BaseTool {
    name = "WriteFile";
    description = "Escreve ou sobrescreve conteúdo em um arquivo local.";
    parameters = {
        type: "object",
        properties: {
            filePath: {
                type: "string",
                description: "O caminho relativo ou absoluto do arquivo a ser criado ou atualizado."
            },
            content: {
                type: "string",
                description: "O conteúdo de texto a ser escrito no arquivo."
            }
        },
        required: ["filePath", "content"]
    };

    public async execute(args: Record<string, any>): Promise<string> {
        try {
            const filePath = String(args.filePath);
            const content = String(args.content);
            const absolutePath = resolveSafeWorkspacePath(filePath, "write");
            
            const dir = path.dirname(absolutePath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }

            fs.writeFileSync(absolutePath, content, "utf-8");
            return `Arquivo escrito com sucesso em: ${toWorkspaceRelativePath(absolutePath)}`;
        } catch (e: any) {
            return `Erro ao escrever no arquivo: ${e.message}`;
        }
    }
}
