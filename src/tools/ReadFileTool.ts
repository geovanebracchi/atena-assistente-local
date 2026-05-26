import { BaseTool } from "../core/BaseTool";
import fs from "fs";
import { resolveSafeWorkspacePath } from "./pathSecurity";

export class ReadFileTool extends BaseTool {
    name = "ReadFile";
    description = "Lê o conteúdo de texto de um arquivo do sistema de arquivos local.";
    parameters = {
        type: "object",
        properties: {
            filePath: {
                type: "string",
                description: "O caminho relativo ou absoluto do arquivo a ser lido."
            }
        },
        required: ["filePath"]
    };

    public async execute(args: Record<string, any>): Promise<string> {
        try {
            const filePath = String(args.filePath);
            const absolutePath = resolveSafeWorkspacePath(filePath, "read");
            
            if (!fs.existsSync(absolutePath)) {
                return `Erro: Arquivo não encontrado em ${absolutePath}`;
            }

            const content = fs.readFileSync(absolutePath, "utf-8");
            return content;
        } catch (e: any) {
            return `Erro ao ler arquivo: ${e.message}`;
        }
    }
}
