import { Bot, Context, NextFunction } from "grammy";
import { AgentController } from "../core/AgentController";
import fs from "fs";
import path from "path";
import https from "https";
import { execFile } from "child_process";
import pdfParse from "pdf-parse";
import { v4 as uuidv4 } from "uuid";
import { getPythonExecutable } from "../utils/pythonRuntime";

const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024;
const MAX_AUDIO_BYTES = 25 * 1024 * 1024;

export class TelegramInputHandler {
    private allowedUsers: string[];
    private tmpDir: string;

    constructor(private controller: AgentController) {
        const allowedStr = process.env.TELEGRAM_ALLOWED_USER_IDS || "";
        this.allowedUsers = allowedStr.split(",").map(s => s.trim());
        this.tmpDir = path.join(process.cwd(), "tmp");
        if (!fs.existsSync(this.tmpDir)) {
            fs.mkdirSync(this.tmpDir, { recursive: true });
        }

        // Auto-fix PATH for FFmpeg installed via Winget without terminal restart
        const localAppData = process.env.LOCALAPPDATA || "";
        const ffmpegWingetPath = path.join(localAppData, "Microsoft", "WinGet", "Packages", "Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe", "ffmpeg-8.1-full_build", "bin");
        if (fs.existsSync(ffmpegWingetPath) && !process.env.PATH?.includes(ffmpegWingetPath)) {
            process.env.PATH = `${ffmpegWingetPath}${path.delimiter}${process.env.PATH}`;
        }
    }

    private async downloadFile(url: string, dest: string, maxBytes: number, safeMeta: Record<string, unknown>): Promise<void> {
        return new Promise((resolve, reject) => {
            const file = fs.createWriteStream(dest);
            let downloadedBytes = 0;
            const request = https.get(url, (response) => {
                if (response.statusCode !== 200) {
                    reject(new Error(`Telegram download failed: status=${response.statusCode}, meta=${JSON.stringify(safeMeta)}`));
                    return;
                }
                response.on("data", (chunk: Buffer) => {
                    downloadedBytes += chunk.length;
                    if (downloadedBytes > maxBytes) {
                        request.destroy(new Error(`Telegram download exceeded limit: maxBytes=${maxBytes}, meta=${JSON.stringify(safeMeta)}`));
                    }
                });
                response.pipe(file);
            });
            file.on('finish', () => {
                file.close();
                resolve();
            });
            request.on('error', (err) => {
                fs.unlink(dest, () => reject(err));
            });
            file.on('error', (err) => {
                fs.unlink(dest, () => reject(err));
            });
            request.setTimeout(15000, () => {
                request.destroy();
                reject(new Error(`Timeout downloading Telegram file: meta=${JSON.stringify(safeMeta)}`));
            });
        });
    }

    private getSafeTelegramFileMeta(tgFile: any, kind: "document" | "audio") {
        return {
            kind,
            file_path: tgFile.file_path,
            file_size: tgFile.file_size
        };
    }

    private assertTelegramFileSize(tgFile: any, maxBytes: number, kind: "document" | "audio") {
        if (typeof tgFile.file_size === "number" && tgFile.file_size > maxBytes) {
            throw new Error(`Telegram ${kind} exceeds size limit: file_size=${tgFile.file_size}, maxBytes=${maxBytes}, file_path=${tgFile.file_path}`);
        }
    }

    public middleware() {
        return async (ctx: Context, next: NextFunction) => {
            const userId = ctx.from?.id.toString();
            if (!userId || !this.allowedUsers.includes(userId)) {
                console.warn(`[Security] Unauthorized access attempt. userId=${userId || "unknown"}`);
                return;
            }
            await next();
        };
    }

    public setupBot(bot: Bot) {
        bot.use(this.middleware());
        
        bot.on("message:text", async (ctx) => {
            const text = ctx.message?.text || "";
            const userId = ctx.from!.id.toString();
            console.log(`[USER] Text message received. userId=${userId}, length=${text.length}`);
            await this.controller.handleMessage(ctx, userId, text);
        });

        bot.on("message:document", async (ctx) => {
            const doc = ctx.message?.document;
            if (!doc) return;

            const isPdf = doc.mime_type === "application/pdf";
            const isMd = doc.file_name?.endsWith(".md");

            if (!isPdf && !isMd) {
                await ctx.reply("⚠️ No momento, só consigo processar texto estruturado (.md), áudio e PDF.");
                return;
            }

            await ctx.replyWithChatAction("typing");
            
            const fileId = doc.file_id;
            const ext = doc.file_name ? path.extname(doc.file_name) : (isPdf ? ".pdf" : ".md");
            const tempFilePath = path.join(this.tmpDir, `${uuidv4()}${ext}`);

            try {
                const tgFile = await ctx.api.getFile(fileId);
                this.assertTelegramFileSize(tgFile, MAX_DOCUMENT_BYTES, "document");
                const safeMeta = this.getSafeTelegramFileMeta(tgFile, "document");
                const fileUrl = `https://api.telegram.org/file/bot${bot.token}/${tgFile.file_path}`;
                
                await this.downloadFile(fileUrl, tempFilePath, MAX_DOCUMENT_BYTES, safeMeta);

                let parsedText = "";
                if (isPdf) {
                    const dataBuffer = fs.readFileSync(tempFilePath);
                    const data = await (pdfParse as any)(dataBuffer);
                    parsedText = data.text;
                } else {
                    parsedText = fs.readFileSync(tempFilePath, "utf8");
                }

                const caption = ctx.message?.caption || "";
                const finalText = `${caption}\n\n[CONTEÚDO DO ARQUIVO ${doc.file_name}]:\n${parsedText}`.trim();

                console.log(`[USER] Document received. fileName=${doc.file_name || "unknown"}, parsedLength=${parsedText.length}`);
                
                const userId = ctx.from!.id.toString();
                await this.controller.handleMessage(ctx, userId, finalText);
            } catch (err: any) {
                console.error(`[TelegramInputHandler] Document process error: ${err.message || String(err)}`);
                await ctx.reply("⚠️ Falha ao processar o arquivo. Pode ser muito grande ou ocorreu um erro na rede.");
            } finally {
                if (fs.existsSync(tempFilePath)) {
                    fs.unlinkSync(tempFilePath);
                }
            }
        });

        bot.on(["message:voice", "message:audio"], async (ctx) => {
            await ctx.replyWithChatAction("record_voice");

            const media = ctx.message?.voice || ctx.message?.audio;
            if (!media) return;

            const fileId = media.file_id;
            const tempFilePath = path.join(this.tmpDir, `${uuidv4()}.ogg`);

            try {
                const tgFile = await ctx.api.getFile(fileId);
                this.assertTelegramFileSize(tgFile, MAX_AUDIO_BYTES, "audio");
                const safeMeta = this.getSafeTelegramFileMeta(tgFile, "audio");
                const fileUrl = `https://api.telegram.org/file/bot${bot.token}/${tgFile.file_path}`;
                
                await this.downloadFile(fileUrl, tempFilePath, MAX_AUDIO_BYTES, safeMeta);

                const baseName = path.basename(tempFilePath, path.extname(tempFilePath));
                const txtFilePath = path.join(this.tmpDir, `${baseName}.txt`);
                
                const command = getPythonExecutable();
                const args = ["-m", "whisper", tempFilePath, "--language", "pt", "--model", "base", "--output_format", "txt", "--output_dir", this.tmpDir];
                
                await new Promise<void>((resolve, reject) => {
                    execFile(command, args, { timeout: 300000 }, (error) => {
                        if (error) {
                            reject(error);
                            return;
                        }
                        resolve();
                    });
                });

                if (!fs.existsSync(txtFilePath)) {
                    throw new Error("Transcribed text file not found.");
                }

                const transcript = fs.readFileSync(txtFilePath, "utf8").trim();
                fs.unlinkSync(txtFilePath);

                console.log(`[USER] Audio transcribed locally. transcriptLength=${transcript.length}`);

                if (!transcript) {
                    await ctx.reply("Áudio vazio captado. Pode reenviar?");
                    return;
                }

                const payload = `[SYSTEM_INSTRUCTION: requires_audio_reply=true, voice_id=pt-BR-ThalitaMultilingualNeural]\n[SYSTEM_NOTE: O áudio transcrito abaixo foi processado localmente e privadamente por você via Whisper na própria máquina, ou seja, NÃO foi enviado para a nuvem.]\n\n${transcript}`;
                
                const userId = ctx.from!.id.toString();
                await this.controller.handleMessage(ctx, userId, payload);

            } catch (err: any) {
                console.error(`[TelegramInputHandler] Audio process error: ${err.message || String(err)}`);
                await ctx.reply("⚠️ Falha ao processar o áudio: arquivo grande demais ou falha no serviço.");
            } finally {
                if (fs.existsSync(tempFilePath)) {
                    fs.unlinkSync(tempFilePath);
                }
            }
        });
    }
}
