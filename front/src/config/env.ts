/**
 * URL base do back-end local (pasta /back), com o prefixo /api/v1.
 *
 * Defina EXPO_PUBLIC_API_URL no arquivo .env (copie de .env.example). Exemplos:
 *  - Celular físico (Expo Go): http://<IP-DO-SEU-COMPUTADOR>:8000/api/v1
 *  - Emulador Android:         http://10.0.2.2:8000/api/v1
 *  - Simulador iOS:            http://localhost:8000/api/v1
 *
 * O IP do computador aparece no `ipconfig` (Windows) ou `ifconfig` (macOS/Linux), e o celular
 * precisa estar na mesma rede Wi-Fi.
 */
export const API_URL: string = (
  process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8000/api/v1'
).replace(/\/+$/, '');

export const REQUEST_TIMEOUT_MS = 15000;

/** Perfis com acesso ao módulo de administração. */
export const ADMIN_ROLES: readonly string[] = [
  'Super Administrador',
  'Administrador',
];
