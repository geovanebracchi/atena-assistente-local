import { Context, InputFile } from "grammy";
import { execFile } from "child_process";
import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { getPythonExecutable } from "../utils/pythonRuntime";

const AUDIO_FAILURE_MESSAGE = "Não consegui gerar o áudio agora. Tente novamente em instantes.";

function getSafeErrorMeta(error: unknown): string {
    if (!error || typeof error !== "object") {
        return `type=${typeof error}`;
    }

    const err = error as { code?: unknown; signal?: unknown; name?: unknown };
    const parts = [`type=${typeof err.name === "string" ? err.name : "Error"}`];
    if (typeof err.code === "string" || typeof err.code === "number") {
        parts.push(`code=${err.code}`);
    }
    if (typeof err.signal === "string" || typeof err.signal === "number") {
        parts.push(`signal=${err.signal}`);
    }
    return parts.join(", ");
}

export class TelegramOutputHandler {
    public async send(ctx: Context, text: string): Promise<void> {
        if (text.trim().startsWith("[AUDIO_REPLY]")) {
            const cleanText = text.replace("[AUDIO_REPLY]", "").trim();
            if (cleanText) {
                await this.sendAudio(ctx, cleanText);
                return;
            }
        }

        if (text.length > 4000) {
            const chunks = text.match(/[\s\S]{1,4000}/g) || [];
            for (const chunk of chunks) {
                await ctx.reply(chunk);
            }
        } else {
            await ctx.reply(text);
        }
    }

    private async sendAudio(ctx: Context, text: string): Promise<void> {
        await ctx.replyWithChatAction("record_voice");
        const tmpDir = path.join(process.cwd(), "tmp");
        if (!fs.existsSync(tmpDir)) {
            fs.mkdirSync(tmpDir, { recursive: true });
        }
        const filePath = path.join(tmpDir, `${uuidv4()}.ogg`);
        const command = getPythonExecutable();
        const args = ["-m", "edge_tts", "--voice", "pt-BR-ThalitaNeural", "--text", text, "--write-media", filePath];

        return new Promise((resolve) => {
            execFile(command, args, async (error) => {
                if (error) {
                    console.error(`[TelegramOutputHandler] TTS generation failed. ${getSafeErrorMeta(error)}`);
                    await ctx.reply(AUDIO_FAILURE_MESSAGE);
                    resolve();
                    return;
                }

                try {
                    await ctx.replyWithVoice(new InputFile(filePath));
                } catch (sendError) {
                    console.error(`[TelegramOutputHandler] TTS voice send failed. ${getSafeErrorMeta(sendError)}`);
                    await ctx.reply(AUDIO_FAILURE_MESSAGE);
                } finally {
                    if (fs.existsSync(filePath)) {
                        fs.unlinkSync(filePath);
                    }
                    resolve();
                }
            });
        });
    }
}
