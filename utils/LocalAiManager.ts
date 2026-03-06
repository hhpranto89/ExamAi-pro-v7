import { CreateMLCEngine, MLCEngine, InitProgressReport } from "@mlc-ai/web-llm";

export interface LocalModel {
  id: string;
  name: string;
  size: string;
  parameters: string;
  isDownloaded: boolean;
  progress?: number;
}

export const AVAILABLE_LOCAL_MODELS: LocalModel[] = [
  { id: "Llama-3.2-1B-Instruct-q4f16_1-MLC", name: "Llama 3.2 1B Instruct", size: "700 MB", parameters: "1.24B", isDownloaded: false },
  { id: "Llama-3.2-3B-Instruct-q4f16_1-MLC", name: "Llama 3.2 3B Instruct", size: "2.0 GB", parameters: "3.2B", isDownloaded: false },
  { id: "Llama-3.1-8B-Instruct-q4f32_1-MLC", name: "Llama 3.1 8B Instruct", size: "4.6 GB", parameters: "8B", isDownloaded: false },
  { id: "Phi-3.5-mini-instruct-q4f16_1-MLC", name: "Phi-3.5 Mini Instruct", size: "2.2 GB", parameters: "3.8B", isDownloaded: false },
  { id: "gemma-2-2b-it-q4f16_1-MLC", name: "Gemma 2 2B IT", size: "1.4 GB", parameters: "2B", isDownloaded: false },
  { id: "gemma-2-9b-it-q4f16_1-MLC", name: "Gemma 2 9B IT", size: "5.4 GB", parameters: "9B", isDownloaded: false },
  { id: "Mistral-7B-Instruct-v0.3-q4f16_1-MLC", name: "Mistral 7B v0.3", size: "4.1 GB", parameters: "7B", isDownloaded: false },
  { id: "Qwen2.5-1.5B-Instruct-q4f16_1-MLC", name: "Qwen 2.5 1.5B", size: "950 MB", parameters: "1.5B", isDownloaded: false },
  { id: "Qwen2.5-7B-Instruct-q4f16_1-MLC", name: "Qwen 2.5 7B", size: "4.2 GB", parameters: "7B", isDownloaded: false },
  { id: "DeepSeek-R1-Distill-Llama-8B-q4f16_1-MLC", name: "DeepSeek R1 (Llama 8B)", size: "4.6 GB", parameters: "8B", isDownloaded: false },
  { id: "DeepSeek-R1-Distill-Qwen-7B-q4f16_1-MLC", name: "DeepSeek R1 (Qwen 7B)", size: "4.2 GB", parameters: "7B", isDownloaded: false }
];

class LocalAiManager {
  private engine: MLCEngine | null = null;
  private currentModelId: string | null = null;

  async loadModel(modelId: string, onProgress?: (progress: InitProgressReport) => void) {
    if (!('gpu' in navigator)) {
      throw new Error("WebGPU is not supported in this browser. Please use a compatible browser like Chrome, Edge, or Firefox Nightly.");
    }

    if (this.engine && this.currentModelId === modelId) return;
    
    this.engine = await CreateMLCEngine(modelId, {
      initProgressCallback: onProgress,
      logLevel: "INFO" // Add logging for better debugging
    });
    this.currentModelId = modelId;
  }

  async generate(prompt: string, systemInstruction?: string): Promise<string> {
    if (!this.engine) throw new Error("Model not loaded");
    
    const messages = [];
    if (systemInstruction) {
      messages.push({ role: "system" as const, content: systemInstruction });
    }
    messages.push({ role: "user" as const, content: prompt });

    const reply = await this.engine.chat.completions.create({
      messages
    });
    
    return reply.choices[0].message.content || "";
  }

  async checkModelDownloaded(modelId: string): Promise<boolean> {
    // WebLLM caches models in IndexedDB. We can't easily check if it's fully downloaded without trying to load it,
    // but we can assume it's not downloaded initially for the UI, or use a heuristic.
    // For simplicity, we'll track it in localStorage.
    return localStorage.getItem(`model_downloaded_${modelId}`) === 'true';
  }

  markModelDownloaded(modelId: string) {
    localStorage.setItem(`model_downloaded_${modelId}`, 'true');
  }
}

export const localAiManager = new LocalAiManager();
