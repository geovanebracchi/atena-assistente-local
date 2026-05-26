export abstract class BaseTool {
    abstract name: string;
    abstract description: string;
    abstract parameters: Record<string, any>; // JSON schema format
    abstract execute(args: Record<string, any>): Promise<string>;
}
