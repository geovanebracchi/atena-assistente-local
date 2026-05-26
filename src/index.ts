import dotenv from "dotenv";
dotenv.config();

import { Bot } from "grammy";
import { AgentController } from "./core/AgentController";
import { TelegramInputHandler } from "./telegram/TelegramInputHandler";

async function main() {
    console.log("Starting SandecoClaw...");

    const token = process.env.TELEGRAM_BOT_TOKEN;
    if (!token || token === "YOUR_TELEGRAM_BOT_TOKEN") {
        console.error("Please configure TELEGRAM_BOT_TOKEN in your .env file.");
        process.exit(1);
    }

    const bot = new Bot(token);
    const controller = new AgentController();
    const inputHandler = new TelegramInputHandler(controller);

    inputHandler.setupBot(bot);

    bot.catch((err) => {
        console.error("[Grammy Error]", err);
    });

    console.log("SandecoClaw Agent is running! Waiting for valid messages...");
    bot.start();
}

main().catch(console.error);
