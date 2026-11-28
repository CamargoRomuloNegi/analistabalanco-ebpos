import { NextRequest, NextResponse } from 'next/server';
import {
  executeFinancialAnalysis,
  type DocumentAnalysisInput,
} from '@/lib/ai-orchestrator';

export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as DocumentAnalysisInput;

    if (!body?.fileName || (!body.base64Data && !body.extractedText)) {
      return NextResponse.json(
        { error: 'Documento inválido ou vazio. Envie um arquivo contábil válido.' },
        { status: 400 }
      );
    }

    const analysis = await executeFinancialAnalysis(body);

    return NextResponse.json({
      analysis,
      aiExecution: analysis.aiExecution,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido';
    console.error('[FinSight API] Analysis error:', message);

    if (
      message.includes('API_KEY_INVALID') ||
      message.includes('PERMISSION_DENIED') ||
      message.includes('(401)')
    ) {
      return NextResponse.json(
        {
          error:
            'Falha de autenticação com o provedor de IA. Verifique a chave configurada no servidor ou na aba Fallback IA (OpenRouter).',
        },
        { status: 403 }
      );
    }

    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      return NextResponse.json(
        {
          error:
            'Limite temporário de requisições atingido. Ative o Fallback IA (OpenRouter) ou aguarde alguns instantes e tente novamente.',
        },
        { status: 429 }
      );
    }

    if (message.includes('não permitido na camada de fallback') || message.includes('HTTPS')) {
      return NextResponse.json({ error: message }, { status: 400 });
    }

    return NextResponse.json(
      {
        error:
          'Não foi possível processar a demonstração financeira enviada. Verifique se o documento contém Balanço Patrimonial, DRE ou Balancete legível — ou configure o Fallback OpenRouter para contingência automática.',
      },
      { status: 500 }
    );
  }
}
