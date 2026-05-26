import path from "path";

const workspaceRoot = process.cwd();
type PathOperation = "read" | "write" | "list" | "create";

const readAllowedRoots = [
    ".",
    "src",
    "specs",
    ".agents",
    "tmp",
    "workspace",
];

const readAllowedFiles = [
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    ".env.example",
];

const writeAllowedRoots = [
    "tmp",
    "workspace",
];

const sensitiveFilePatterns = [
    /^\.env(?:\..*)?$/i,
    /^id_rsa$/i,
    /^id_ed25519$/i,
    /(?:^|[/\\])data[/\\].*\.sqlite(?:-.+)?$/i,
    /\.pem$/i,
    /\.key$/i,
];

function isSensitivePath(relativePath: string): boolean {
    const normalized = relativePath.replace(/\\/g, "/");
    const baseName = path.basename(normalized);
    return sensitiveFilePatterns.some(pattern => pattern.test(normalized) || pattern.test(baseName));
}

function normalizeRelativePath(relativePath: string): string {
    return relativePath === "" ? "." : relativePath.replace(/\\/g, "/");
}

function isUnderAllowedRoot(relativePath: string, allowedRoots: string[]): boolean {
    const normalized = normalizeRelativePath(relativePath).toLowerCase();
    return allowedRoots.some(root => {
        const normalizedRoot = root.toLowerCase();
        return normalized === normalizedRoot || normalized.startsWith(`${normalizedRoot}/`);
    });
}

function assertOperationAllowed(relativePath: string, operation: PathOperation): void {
    const normalized = normalizeRelativePath(relativePath);
    if (operation === "read" || operation === "list") {
        const isAllowedFile = readAllowedFiles.some(file => normalized.toLowerCase() === file.toLowerCase());
        if (!isAllowedFile && !isUnderAllowedRoot(normalized, readAllowedRoots)) {
            throw new Error("Caminho nao permitido para leitura/listagem.");
        }
        return;
    }

    const writeRoots = process.env.ALLOW_AGENT_SOURCE_WRITE === "true"
        ? [...writeAllowedRoots, "src"]
        : writeAllowedRoots;

    if (!isUnderAllowedRoot(normalized, writeRoots)) {
        throw new Error("Caminho nao permitido para escrita/criacao.");
    }
}

export function resolveSafeWorkspacePath(inputPath: string, operation: PathOperation = "read"): string {
    if (!inputPath || !inputPath.trim()) {
        throw new Error("Caminho vazio nao permitido.");
    }

    if (path.isAbsolute(inputPath)) {
        throw new Error("Caminhos absolutos nao sao permitidos.");
    }

    const resolvedPath = path.resolve(workspaceRoot, inputPath);
    const relativePath = normalizeRelativePath(path.relative(workspaceRoot, resolvedPath));

    if (relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
        throw new Error("Caminho fora da raiz permitida do workspace.");
    }

    if (isSensitivePath(relativePath)) {
        throw new Error("Acesso bloqueado a arquivo sensivel.");
    }

    assertOperationAllowed(relativePath, operation);

    return resolvedPath;
}

export function toWorkspaceRelativePath(absolutePath: string): string {
    return normalizeRelativePath(path.relative(workspaceRoot, absolutePath));
}
