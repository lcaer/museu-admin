/**
 * Tipos que espelham os contratos reais do back-end (nest_museu).
 * Envelope: ApiResponse<T> em commons/response/api.response.ts
 * Paginação: Page<T> em commons/pagination/pagination.sistema.ts
 */

export interface ApiLink {
  href: string;
  method?: string;
}

export interface ApiEnvelope<T> {
  status: number;
  timestamp: string;
  path?: string | null;
  mensagem?: string;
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
  nomeRoles?: string;
  nomeResources?: string;
}

export interface User {
  idUsuario: number;
  // firstName/lastName não têm @Expose na UsuarioResponse; podem não vir.
  firstName?: string;
  lastName?: string;
  username: string;
  active: boolean;
  imagePath?: string;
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

/* ------------------------- Payloads de criação ------------------------- */

export interface UserCreatePayload {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  roleIds: number[];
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
