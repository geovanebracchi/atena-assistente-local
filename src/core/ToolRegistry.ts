import { BaseTool } from "./BaseTool";

export class ToolRegistry {
    private tools: Map<string, BaseTool> = new Map();

    public register(tool: BaseTool): void {
        this.tools.set(tool.name, tool);
    }

    public getTool(name: string): BaseTool | undefined {
        return this.tools.get(name);
    }

    public getAllTools(): BaseTool[] {
        return Array.from(this.tools.values());
    }

    public async executeTool(name: string, args: Record<string, any>): Promise<string> {
        const tool = this.getTool(name);
        if (!tool) {
            throw new Error(`Tool ${name} not found in registry`);
        }
        try {
            return await tool.execute(args);
        } catch (e: any) {
            return `{"error": "${e.message || String(e)}"}`;
        }
    }
}
