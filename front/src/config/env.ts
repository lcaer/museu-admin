/**
 * URL base da API (com prefixo de versão `api/v1`, definido em SIS_MUSEU.ROTA_VERSIONAMENTO).
 *
 * Defina EXPO_PUBLIC_API_URL no arquivo .env. Exemplos:
 *  - Android Emulator: http://10.0.2.2:8000/api/v1
 *  - iOS Simulator:    http://localhost:8000/api/v1
 *  - Celular físico:   http://<IP-DA-SUA-MAQUINA>:8000/api/v1
 *
 * Em produção use HTTPS.
 */
export const API_URL: string = (
  process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8000/api/v1'
).replace(/\/+$/, '');

export const REQUEST_TIMEOUT_MS = 15000;

/** Nomes de role com acesso ao módulo (ROLES_NAME no back-end). */
export const ADMIN_ROLES: readonly string[] = [
  'Super Administrador',
  'Administrador',
];
