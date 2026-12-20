import { generateText } from "ai"
import { createOpenAICompatible } from "@ai-sdk/openai-compatible"
import { z } from "zod"
import { products } from "@/lib/platform/data"
import {
  explanationSchema,
  PROMPT_VERSION,
  recompute,
  SYSTEM_PROMPT,
  templateExplanation,
  validate,
  ValidationError,
} from "@/lib/platform/explain"

export const maxDuration = 60

const MAX_ATTEMPTS = 2

const OUTPUT_FORMAT = `\n\n只输出一个 JSON 对象，不要 Markdown 代码块，不要任何其他文字。字段如下：
{"replenishment_reason": string, "quantity_analysis": string, "stockout_risk": string, "stockout_risk_date": string | null, "evidence_ids": string[], "suggested_quantity": number | null, "unit": string}`

const bodySchema = z.object({ sku: z.string(), delay: z.number().int().min(0).max(14) })

function parseJson(text: string) {
  const start = text.indexOf("{")
  const end = text.lastIndexOf("}")
  if (start < 0 || end <= start) throw new Error("invalid_json")
  const result = explanationSchema.safeParse(JSON.parse(text.slice(start, end + 1)))
  if (!result.success) throw new Error("invalid_json")
  return result.data
}

function getModel() {
  const apiKey = process.env.LLM_API_KEY
  const baseURL = process.env.LLM_BASE_URL
  const modelId = process.env.LLM_MODEL
  if (!apiKey || !baseURL || !modelId) return { modelId: modelId ?? "未配置", model: null }
  const provider = createOpenAICompatible({ name: "custom-llm", apiKey, baseURL })
  return { modelId, model: provider.chatModel(modelId) }
}

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return Response.json({ error: "invalid_request" }, { status: 400 })

  const product = products.find((p) => p.sku_id === parsed.data.sku)
  if (!product) return Response.json({ error: "unknown_sku" }, { status: 404 })

  // 分析结果在服务端按快照重算，不信任客户端传来的任何数字。
  const { ctx } = recompute(product, parsed.data.delay)
  const { model, modelId } = getModel()
  const base = { prompt_version: PROMPT_VERSION, sku_id: ctx.sku_id, model: modelId }

  if (ctx.status === "BLOCKED") {
    return Response.json({ ...base, source: "TEMPLATE", reason: "BLOCKED", explanation: templateExplanation(ctx), attempts: 0 })
  }
  if (!model) {
    return Response.json({ ...base, source: "TEMPLATE", reason: "model_not_configured", explanation: templateExplanation(ctx), attempts: 0 })
  }

  const started = Date.now()
  let feedback = ""
  let lastError = "unknown"

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const { text } = await generateText({
        model,
        system: SYSTEM_PROMPT + OUTPUT_FORMAT,
        maxOutputTokens: 1500,
        timeout: 45_000,
        prompt: JSON.stringify(ctx) + feedback,
      })
      const output = parseJson(text)
      validate(output, ctx)
      return Response.json({
        ...base,
        source: "AI",
        explanation: output,
        attempts: attempt,
        latency_ms: Date.now() - started,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : ""
      lastError =
        error instanceof ValidationError
          ? error.code
          : message === "invalid_json" || error instanceof SyntaxError
            ? "invalid_json"
            : /401|403|api key|unauthorized/i.test(message)
              ? "auth_failed"
              : "model_error"
      if (lastError === "auth_failed") break
      feedback = `\n\n上一次输出未通过校验（${lastError}），请严格遵守规则重新生成。`
    }
  }

  return Response.json({
    ...base,
    source: "TEMPLATE",
    reason: lastError,
    explanation: templateExplanation(ctx),
    attempts: MAX_ATTEMPTS,
    latency_ms: Date.now() - started,
  })
}
