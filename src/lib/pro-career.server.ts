import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import type { z } from "zod";

type StructuredInput<T> = {
  name: string;
  schema: Record<string, unknown>;
  result: z.ZodType<T>;
  instructions: string;
  input: string;
};

/** Streams to completion so longer reasoning responses do not hit a buffered-request deadline. */
export async function generateStructured<T>({ name, schema, result, instructions, input }: StructuredInput<T>): Promise<T> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions,
    input: [{ role: "user", content: [{ type: "input_text", text: input }] }],
    text: { format: { type: "json_schema", name, strict: true, schema } },
  });
  let text = "";
  let refusal = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
    if (event.type === "response.refusal.delta") refusal += event.delta;
  }
  if (refusal) throw new Error("AI_REFUSAL");
  return result.parse(JSON.parse(text));
}

export function aiFailure(error: unknown, area: string): string {
  if (error instanceof GatewayError) {
    console.error(`[${area}]`, error.code, error.httpStatus);
    if (error.httpStatus === 429) return "Şu an çok fazla istek var. Biraz sonra tekrar dene.";
    if (error.httpStatus === 402) return "Analiz servisi geçici olarak kullanılamıyor.";
  } else if (error instanceof Error && error.message === "AI_REFUSAL") {
    return "Bu içerik için değerlendirme üretilemedi. Metni değiştirip tekrar dene.";
  } else {
    console.error(`[${area}]`, error);
  }
  return "Değerlendirme şu an yapılamadı. Biraz sonra tekrar dene.";
}

