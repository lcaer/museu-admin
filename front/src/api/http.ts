import { API_URL, REQUEST_TIMEOUT_MS } from '../config/env';
import type { ApiEnvelope } from '../types/api';
import { ApiError, extractFieldErrors, extractMessage } from './errors';

/**
 * Cliente HTTP.
 *
 * A API autentica por cookies HttpOnly (`Authentication` e `Refresh`), definidos em
 * POST /credentials/session. No React Native o `fetch` usa o cookie jar nativo
 * (NSHTTPCookieStorage no iOS, CookieManager/OkHttp no Android) quando
 * `credentials: 'include'`, então não guardamos token em JS.
 */

type Query = Record<string, string | number | boolean | undefined | null>;

interface RequestOptions {
  query?: Query;
  body?: unknown;
  /** Não tenta renovar a sessão em caso de 401 (usado nas rotas de auth). */
  skipRefresh?: boolean;
}

let unauthorizedHandler: (() => void) | null = null;

/** Registrado pelo AuthContext para deslogar quando a sessão não puder ser renovada. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function buildUrl(path: string, query?: Query): string {
  const qs: string[] = [];
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue;
      qs.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }
  return `${API_URL}${path}${qs.length ? `?${qs.join('&')}` : ''}`;
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

async function send<T>(
  method: string,
  path: string,
  options: RequestOptions,
): Promise<ApiEnvelope<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(buildUrl(path, options.query), {
      method,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        // Evitam a página de aviso de túneis (localtunnel / ngrok) usados em testes.
        'bypass-tunnel-reminder': 'true',
        'ngrok-skip-browser-warning': 'true',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError';
    throw new ApiError(
      aborted
        ? 'O servidor demorou demais para responder.'
        : `Sem conexão com o servidor (${API_URL}). Verifique sua internet.`,
      0,
    );
  } finally {
    clearTimeout(timer);
  }

  const body = await parseBody(response);

  if (!response.ok) {
    throw new ApiError(
      extractMessage(body, `Falha na requisição (${response.status}).`),
      response.status,
      extractFieldErrors(body),
    );
  }

  return (body ?? { status: response.status, timestamp: new Date().toISOString() }) as ApiEnvelope<T>;
}

/** Evita várias renovações simultâneas quando várias requisições recebem 401 juntas. */
let refreshInFlight: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = send('PUT', '/credentials/session', { skipRefresh: true })
      .then(() => true)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

async function request<T>(
  method: string,
  path: string,
  options: RequestOptions = {},
): Promise<ApiEnvelope<T>> {
  try {
    return await send<T>(method, path, options);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && !options.skipRefresh) {
      const renewed = await refreshSession();
      if (renewed) return send<T>(method, path, { ...options, skipRefresh: true });
      unauthorizedHandler?.();
    }
    throw error;
  }
}

export const http = {
  get: <T>(path: string, query?: Query) => request<T>('GET', path, { query }),
  post: <T>(path: string, body?: unknown, opts?: Pick<RequestOptions, 'skipRefresh'>) =>
    request<T>('POST', path, { body, ...opts }),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, { body }),
  delete: <T>(path: string) => request<T>('DELETE', path),
};
