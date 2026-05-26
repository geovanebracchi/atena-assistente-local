import { IProvider } from "./IProvider";
import { GeminiProvider } from "./GeminiProvider";

export class ProviderFactory {
    public static createProvider(providerName: string): IProvider {
        const name = providerName.toLowerCase();
        if (name === "gemini") {
            const key = process.env.GEMINI_API_KEY;
            if (!key) throw new Error("GEMINI_API_KEY is not set in environment.");
            return new GeminiProvider(key);
        }
        
        console.warn(`[ProviderFactory] Provider ${providerName} not implemented or missing. Falling back to Gemini.`);
        const key = process.env.GEMINI_API_KEY;
        if (!key) throw new Error("GEMINI_API_KEY is not set in environment.");
        return new GeminiProvider(key);
    }
}
