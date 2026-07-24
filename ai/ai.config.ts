import { createOpenRouter } from "@openrouter/ai-sdk-provider";

export function getAgentModel() {
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY environment variable is not set");
  }
  
  const provider = createOpenRouter({ apiKey: process.env.OPENROUTER_API_KEY });

  const modelId = process.env.OPENROUTER_DEFAULT_MODEL;
  
  if (!modelId) {
    throw new Error("OPENROUTER_DEFAULT_MODEL environment variable is not set");
  }

  return provider(modelId);
}