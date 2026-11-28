import { NextRequest, NextResponse } from 'next/server';
import {
  DEFAULT_OPENROUTER_BASE_URL,
  validateFallbackBaseUrl,
} from '@/lib/ai-orchestrator';

interface TestConnectionBody {
  apiKey?: string;
  model?: string;
  baseUrl?: string;
}

export async function GET() {
  return NextResponse.json({
    serverKeyConfigured: Boolean((process.env.OPENROUTER_API_KEY ?? '').trim()),
    defaultModel:
      (process.env.OPENROUTER_DEFAULT_MODEL ?? '').trim() || 'openai/gpt-4o-mini',
    defaultBaseUrl: DEFAULT_OPENROUTER_BASE_URL,
  });
}

export async function POST(req: NextRequest) {
  const startTime = Date.now();

  try {
    const body = (await req.json()) as TestConnectionBody;
    const resolvedKey =
      (body.apiKey ?? '').trim() || (process.env.OPENROUTER_API_KEY ?? '').trim();

    if (!resolvedKey) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Informe uma chave de acesso OpenRouter ou configure OPENROUTER_API_KEY no servidor para testar a conexão.',
        },
        { status: 400 }
      );
    }

    const baseUrl = validateFallbackBaseUrl(body.baseUrl);
    const model =
      (body.model ?? '').trim() ||
      (process.env.OPENROUTER_DEFAULT_MODEL ?? '').trim() ||
      'openai/gpt-4o-mini';

    const isOpenRouterHost = new URL(baseUrl).hostname.endsWith('openrouter.ai');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resolvedKey}`,
          ...(isOpenRouterHost
            ? {
                'HTTP-Referer': process.env.APP_URL || 'https://finsight-contabil.local',
                'X-Title': 'FinSight Contabil AI',
              }
            : {}),
        },
        body: JSON.stringify({
          model,
          max_tokens: 16,
          temperature: 0,
          messages: [
            {
              role: 'user',
              content: 'Responda exatamente com a palavra OK.',
            },
          ],
        }),
        signal: controller.signal,
      });

      const rawText = await response.text();
      const latencyMs = Date.now() - startTime;

      if (!response.ok) {
        let detail = `Erro HTTP ${response.status}`;
        try {
          const parsedErr = JSON.parse(rawText);
          detail = parsedErr?.error?.message || parsedErr?.message || detail;
        } catch {
          // ignore non-json body
        }
        return NextResponse.json(
          {
            ok: false,
            error: `Falha na validação (${response.status}): ${detail}`,
            latencyMs,
          },
          { status: response.status === 401 ? 401 : 400 }
        );
      }

      const data = JSON.parse(rawText) as {
        model?: string;
        choices?: Array<{ message?: { content?: string } }>;
      };

      return NextResponse.json({
        ok: true,
        modelUsed: data.model || model,
        latencyMs,
        replyPreview: (data.choices?.[0]?.message?.content ?? 'OK').trim().slice(0, 40),
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    const message =
      err instanceof Error
        ? err.name === 'AbortError'
          ? 'Tempo limite esgotado (20s) ao aguardar resposta do provedor OpenRouter.'
          : err.message
        : 'Não foi possível testar a conexão com o provedor OpenRouter.';

    return NextResponse.json(
      {
        ok: false,
        error: message,
        latencyMs: Date.now() - startTime,
      },
      { status: 400 }
    );
  }
}
