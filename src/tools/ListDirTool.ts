import { BaseTool } from "../core/BaseTool";
import fs from "fs";
import { resolveSafeWorkspacePath, toWorkspaceRelativePath } from "./pathSecurity";

export class ListDirTool extends BaseTool {
    name = "ListDir";
    description = "Lista todos os arquivos e pastas dentro de um diretorio especificado.";
    parameters = {
        type: "object",
        properties: {
            dirPath: {
                type: "string",
                description: "O caminho relativo do diretorio para listar."
            }
        },
        required: ["dirPath"]
    };

    public async execute(args: Record<string, any>): Promise<string> {
        try {
            const dirPath = String(args.dirPath);
            const absolutePath = resolveSafeWorkspacePath(dirPath, "list");

            if (!fs.existsSync(absolutePath)) {
                return `Erro: Diretorio nao encontrado em ${toWorkspaceRelativePath(absolutePath)}`;
            }

            const items = fs.readdirSync(absolutePath, { withFileTypes: true });

            let output = `[Conteudo de ${toWorkspaceRelativePath(absolutePath)}]\n`;
            for (const item of items) {
                const mark = item.isDirectory() ? "[DIR]" : "[FILE]";
                output += `- ${mark} ${item.name}\n`;
            }

            if (items.length === 0) {
                output += "(diretorio vazio)";
            }

            return output.trim();
        } catch (e: any) {
            return `Erro ao listar diretorio: ${e.message}`;
        }
    }
}
