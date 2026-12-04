/**
 * Validações de formulário. O back local aplica as mesmas regras, então o app
 * mostra os erros antes de enviar e, se o servidor recusar, mostra a mensagem dele.
 */

export type Validator = (value: string) => string | undefined;

export const required =
  (label: string): Validator =>
  (v) =>
    v.trim().length === 0 ? `${label} é obrigatório.` : undefined;

export const minLength =
  (label: string, min: number): Validator =>
  (v) =>
    v.trim().length < min ? `${label} deve ter no mínimo ${min} caracteres.` : undefined;

export const maxLength =
  (label: string, max: number): Validator =>
  (v) =>
    v.trim().length > max ? `${label} deve ter no máximo ${max} caracteres.` : undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const email =
  (label = 'E-mail'): Validator =>
  (v) =>
    EMAIL_RE.test(v.trim()) ? undefined : `${label} inválido.`;

const PASSWORD_RE = /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=!]).*$/;

export const strongPassword =
  (label = 'Senha'): Validator =>
  (v) =>
    PASSWORD_RE.test(v)
      ? undefined
      : `${label} deve conter letra maiúscula, minúscula, número e caractere especial (@#$%^&+=!).`;

export const matches =
  (other: () => string, label: string): Validator =>
  (v) =>
    v === other() ? undefined : `${label} não confere com a senha.`;

/** Executa os validadores em ordem e devolve a primeira mensagem de erro. */
export function validate(value: string, ...validators: Validator[]): string | undefined {
  for (const validator of validators) {
    const error = validator(value);
    if (error) return error;
  }
  return undefined;
}

/** Regras por campo — reutilizadas pelos formulários. */
export const rules = {
  firstName: (v: string) =>
    validate(v, required('Primeiro nome'), maxLength('Primeiro nome', 100)),
  lastName: (v: string) => validate(v, required('Último nome'), maxLength('Último nome', 100)),
  username: (v: string) =>
    validate(v, required('Nome de usuário'), minLength('Nome de usuário', 3), maxLength('Nome de usuário', 100)),
  email: (v: string) =>
    validate(v, required('E-mail'), minLength('E-mail', 6), maxLength('E-mail', 100), email()),
  loginPassword: (v: string) =>
    validate(v, required('Senha'), minLength('Senha', 6), maxLength('Senha', 20)),
  newPassword: (v: string) =>
    validate(v, required('Senha'), minLength('Senha', 6), maxLength('Senha', 20), strongPassword()),
  /** Na edição, deixar em branco mantém a senha atual. */
  optionalNewPassword: (v: string) =>
    v.length === 0
      ? undefined
      : validate(v, minLength('Senha', 6), maxLength('Senha', 20), strongPassword()),
  roleName: (v: string) =>
    validate(v, required('Nome da role'), minLength('Nome da role', 3), maxLength('Nome da role', 100)),
  resourceName: (v: string) =>
    validate(
      v,
      required('Nome do recurso'),
      minLength('Nome do recurso', 3),
      maxLength('Nome do recurso', 100),
    ),
};
