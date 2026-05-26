import fs from "fs";
import path from "path";

export function getPythonExecutable(): string {
    const venvPython = process.platform === "win32"
        ? path.join(process.cwd(), ".venv", "Scripts", "python.exe")
        : path.join(process.cwd(), ".venv", "bin", "python");

    if (fs.existsSync(venvPython)) {
        return venvPython;
    }

    return process.platform === "win32" ? "py" : "python3";
}
