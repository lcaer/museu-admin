/**
 * Tipos dos dados trocados com o back-end local (pasta /back).
 * Todas as respostas vêm no envelope ApiEnvelope<T>; as listas vêm em Page<T>.
 */

export interface ApiLink {
  href: string;
  method?: string;
}

export interface ApiEnvelope<T> {
  status: number;
  timestamp: string;
  path?: string | null;
  mensagem?: string | unknown;
  erro?: string | null;
  dados?: T | null;
  metodo?: string;
  _links?: Record<string, ApiLink>;
}

export interface Page<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  pageSize: number;
  page: number;
  lastPage: number;
  fields: string;
  order: string;
}

export type SortOrder = 'ASC' | 'DESC';

export interface ListParams {
  page?: number;
  pageSize?: number;
  field?: string;
  order?: SortOrder;
  search?: string;
}

/** GET /credentials/session/me e POST /credentials/session */
export interface Session {
  idUsuario: number;
  email: string;
  username: string;
  roles: string[];
}

export interface Role {
  idRoles: number;
  nomeRoles: string;
}

export interface Resource {
  idResources: number;
  nomeResources: string;
}

export type PermissionAction = 'create' | 'read' | 'update' | 'delete';
export type PermissionPossession = 'own' | 'any';

export interface Permission {
  idPermissions: number;
  role: Role;
  resource: Resource;
  action: string;
  possession: string;
}

export interface User {
  idUsuario: number;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  active: boolean;
  roles: Role[];
}

export interface Contact {
  idContact: number;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  message: string;
  agreedToPrivacy: boolean;
  createdAt: string;
}

/* ------------------------- Payloads de criação/edição ------------------------- */

export interface UserCreatePayload {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  roleIds: number[];
  active: boolean;
}

/** Na edição a senha é opcional: só vai no corpo quando o usuário digita uma nova. */
export interface UserUpdatePayload {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  roleIds: number[];
  active: boolean;
  password?: string;
  confirmPassword?: string;
}

export interface RoleCreatePayload {
  nomeRoles: string;
}

export interface ResourceCreatePayload {
  nomeResources: string;
}

export interface PermissionCreatePayload {
  role: { idRoles: number };
  resource: { idResources: number };
  action: PermissionAction;
}
