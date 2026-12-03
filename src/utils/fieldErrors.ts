import type { FieldErrors } from '../api/errors';

/**
 * Procura a mensagem de erro do servidor para um campo. O back-end pode identificar o
 * campo pelo nome da propriedade (`firstName`) ou pelo rótulo (`Primeiro Nome`).
 */
export function serverMessage(errors: FieldErrors, ...keys: string[]): string | undefined {
  const wanted = keys.map((k) => k.toLowerCase());
  for (const [key, messages] of Object.entries(errors)) {
    if (wanted.includes(key.toLowerCase()) && messages.length > 0) return messages[0];
  }
  return undefined;
}
