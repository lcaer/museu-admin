export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: FieldErrors;

  constructor(message: string, status: number, fieldErrors: FieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }

  get isNetwork(): boolean {
    return this.status === 0;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * O back-end pode devolver erros de validação (422) em dois formatos:
 *  1. dados: { campo: ['msg', ...] }            (UnprocesseableEntityExceptionFilter)
 *  2. mensagem: [{ campo: 'Rótulo', mensagens: ['msg', ...] }]  (exceptionFactory do main.ts)
 * Este parser aceita os dois.
 */
export function extractFieldErrors(body: unknown): FieldErrors {
  const out: FieldErrors = {};
  if (!isRecord(body)) return out;

  const dados = body.dados;
  if (isRecord(dados)) {
    for (const [key, value] of Object.entries(dados)) {
      if (Array.isArray(value)) out[key] = value.map(String);
    }
  }

  const mensagem = body.mensagem ?? body.message;
  if (Array.isArray(mensagem)) {
    for (const item of mensagem) {
      if (isRecord(item) && typeof item.campo === 'string' && Array.isArray(item.mensagens)) {
        out[item.campo] = [...(out[item.campo] ?? []), ...item.mensagens.map(String)];
      }
    }
  }
  return out;
}

export function extractMessage(body: unknown, fallback: string): string {
  if (!isRecord(body)) return fallback;
  const raw = body.mensagem ?? body.message;
  if (typeof raw === 'string' && raw.trim()) return raw;
  if (Array.isArray(raw)) {
    const strings = raw.filter((m): m is string => typeof m === 'string');
    if (strings.length) return strings.join('\n');
  }
  if (typeof body.erro === 'string' && body.erro.trim()) return body.erro;
  return fallback;
}

/** Mensagem amigável para exibir ao usuário a partir de qualquer erro. */
export function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.isNetwork) return error.message;
    if (error.status === 401) return 'Sua sessão expirou. Entre novamente.';
    if (error.status === 403) return 'Você não tem permissão para esta ação.';
    if (error.status === 429) return 'Muitas requisições. Aguarde um instante e tente de novo.';
    if (error.status >= 500) return 'Erro no servidor. Tente novamente em instantes.';
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return 'Ocorreu um erro inesperado.';
}
