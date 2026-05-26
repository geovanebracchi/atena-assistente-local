import { BaseTool } from "../core/BaseTool";
import fs from "fs";
import { resolveSafeWorkspacePath } from "./pathSecurity";

export class CreateFolderTool extends BaseTool {
    name = "CreateFolder";
    description = "Cria um novo diretório de forma recursiva (incluindo pastas pais, se necessário) no sistema de arquivos local.";
    parameters = {
        type: "object",
        properties: {
            folderPath: {
                type: "string",
                description: "O caminho relativo ou absoluto da pasta que deve ser criada. Ex: 'meu_app/src'."
            }
        },
        required: ["folderPath"]
    };

    public async execute(args: Record<string, any>): Promise<string> {
        try {
            const folderPath = String(args.folderPath);
            const absolutePath = resolveSafeWorkspacePath(folderPath, "create");
            
            if (fs.existsSync(absolutePath)) {
                return `Pasta já existe em: ${absolutePath}`;
            }

            fs.mkdirSync(absolutePath, { recursive: true });
            return `Pasta criada com sucesso em: ${absolutePath}`;
        } catch (e: any) {
            return `Erro ao criar pasta: ${e.message}`;
        }
    }
}
