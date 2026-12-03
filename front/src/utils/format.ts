const pad = (n: number) => String(n).padStart(2, '0');

/** dd/mm/aaaa hh:mm — formatação manual para não depender de Intl no Hermes. */
export function formatDateTime(iso: string | undefined | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fullName(first?: string, last?: string): string {
  return [first, last].filter(Boolean).join(' ');
}

export const ACTION_LABELS: Record<string, string> = {
  create: 'Criar',
  read: 'Ler',
  update: 'Atualizar',
  delete: 'Excluir',
};

export const POSSESSION_LABELS: Record<string, string> = {
  own: 'Próprios',
  any: 'Qualquer',
};
