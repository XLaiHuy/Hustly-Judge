import OpenAI from "openai";
import { z } from "zod";
export async function generate<T>(prompt: string, schema: z.ZodType<T>) {
  const apiKey = process.env.NVIDIA_API_KEY?.trim();
  if (!apiKey)
    return {
      mode: "manual",
      reason: "NVIDIA_API_KEY missing",
      data: null,
    } as const;
  try {
    const client = new OpenAI({
      apiKey,
      baseURL: "https://integrate.api.nvidia.com/v1",
      timeout: 12000,
      maxRetries: 0,
    });
    const response = await client.chat.completions.create({
      model: process.env.NVIDIA_MODEL || "meta/llama-3.3-70b-instruct",
      messages: [{ role: "user", content: prompt }],
      temperature: 0,
      max_tokens: 128,
      response_format: { type: "json_object" },
    });
    return {
      mode: "live",
      data: schema.parse(JSON.parse(response.choices[0].message.content ?? "")),
    } as const;
  } catch {
    return {
      mode: "manual",
      reason: "NIM unavailable or invalid response",
      data: null,
    } as const;
  }
}
