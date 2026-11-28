import * as XLSX from 'xlsx';
import mammoth from 'mammoth';

export interface ParsedDocumentPayload {
  fileName: string;
  fileType: 'pdf' | 'spreadsheet' | 'docx';
  mimeType: string;
  base64Data?: string;
  extractedText?: string;
  previewSummary: string;
}

const MAX_FILE_SIZE_BYTES = 18 * 1024 * 1024; // 18 MB

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function sheetRowsToMarkdown(rows: unknown[][]): string {
  const nonEmptyRows = rows
    .map((row) =>
      row.map((cell) => {
        if (cell === null || cell === undefined) return '';
        return String(cell).replace(/\|/g, '/').replace(/\r?\n/g, ' ').trim();
      })
    )
    .filter((row) => row.some((cell) => cell.length > 0));

  if (nonEmptyRows.length === 0) return '';

  const maxCols = Math.max(...nonEmptyRows.map((r) => r.length));
  const normalized = nonEmptyRows.map((r) => {
    const padded = [...r];
    while (padded.length < maxCols) padded.push('');
    return padded;
  });

  const header = `| ${normalized[0].join(' | ')} |`;
  const separator = `| ${normalized[0].map(() => '---').join(' | ')} |`;
  const body = normalized.slice(1).map((r) => `| ${r.join(' | ')} |`);

  return [header, separator, ...body].join('\n');
}

function htmlToStructuredMarkdown(html: string): string {
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const blocks: string[] = [];

  const processNode = (el: Element) => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'table') {
      const trs = Array.from(el.querySelectorAll('tr'));
      const rows = trs.map((tr) =>
        Array.from(tr.querySelectorAll('th, td')).map((cell) =>
          (cell.textContent ?? '').replace(/\s+/g, ' ').trim()
        )
      );
      const mdTable = sheetRowsToMarkdown(rows);
      if (mdTable) blocks.push(mdTable);
      return;
    }

    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'h4') {
      const text = (el.textContent ?? '').trim();
      if (text) blocks.push(`## ${text}`);
      return;
    }

    if (tag === 'p' || tag === 'li') {
      const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (text) blocks.push(text);
      return;
    }

    Array.from(el.children).forEach(processNode);
  };

  Array.from(doc.body.children).forEach(processNode);
  return blocks.join('\n\n');
}

export async function parseFinancialFile(file: File): Promise<ParsedDocumentPayload> {
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `O arquivo "${file.name}" excede o limite de 18 MB. Reduza o tamanho ou envie apenas as páginas das demonstrações.`
    );
  }

  const lowerName = file.name.toLowerCase();

  // 1. PDF -> Native Gemini multimodal inlineData
  if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
    const buffer = await file.arrayBuffer();
    const base64Data = arrayBufferToBase64(buffer);
    return {
      fileName: file.name,
      fileType: 'pdf',
      mimeType: 'application/pdf',
      base64Data,
      previewSummary: `PDF pronto para leitura multimodal direta (${(file.size / 1024).toFixed(0)} KB)`,
    };
  }

  // 2. Excel / CSV -> SheetJS to structured Markdown tables
  if (
    lowerName.endsWith('.xlsx') ||
    lowerName.endsWith('.xls') ||
    lowerName.endsWith('.csv')
  ) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', raw: false });
    const sheetSections: string[] = [];

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      if (!sheet) continue;
      const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: '',
        blankrows: false,
      });
      const md = sheetRowsToMarkdown(rows);
      if (md) {
        sheetSections.push(`### Aba: ${sheetName}\n\n${md}`);
      }
    }

    const combined = sheetSections.join('\n\n---\n\n').trim();
    if (!combined) {
      throw new Error(
        `A planilha "${file.name}" não contém dados legíveis. Verifique se há valores preenchidos nas abas.`
      );
    }

    return {
      fileName: file.name,
      fileType: 'spreadsheet',
      mimeType: file.type || 'text/markdown',
      extractedText: combined,
      previewSummary: `${workbook.SheetNames.length} aba(s) extraída(s) via SheetJS em formato tabular Markdown`,
    };
  }

  // 3. Word .docx -> Mammoth HTML (preserving tables) + fallback raw text
  if (lowerName.endsWith('.docx')) {
    const buffer = await file.arrayBuffer();
    const htmlResult = await mammoth.convertToHtml({ arrayBuffer: buffer });
    let extracted = htmlToStructuredMarkdown(htmlResult.value);

    if (!extracted || extracted.length < 40) {
      const rawResult = await mammoth.extractRawText({ arrayBuffer: buffer });
      extracted = rawResult.value.trim();
    }

    if (!extracted) {
      throw new Error(
        `Não foi possível extrair texto ou tabelas do documento "${file.name}".`
      );
    }

    return {
      fileName: file.name,
      fileType: 'docx',
      mimeType: 'text/markdown',
      extractedText: extracted,
      previewSummary: `Documento Word convertido via Mammoth (${extracted.length.toLocaleString('pt-BR')} caracteres)`,
    };
  }

  throw new Error(
    'Formato não suportado. Envie arquivos .pdf, .xlsx, .xls, .csv ou .docx.'
  );
}
