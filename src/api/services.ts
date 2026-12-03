import type {
  Contact,
  ListParams,
  Page,
  Permission,
  PermissionCreatePayload,
  Resource,
  ResourceCreatePayload,
  Role,
  RoleCreatePayload,
  Session,
  User,
  UserCreatePayload,
} from '../types/api';
import { ApiError } from './errors';
import { http } from './http';

function unwrap<T>(envelope: { dados?: T | null; mensagem?: string }, what: string): T {
  if (envelope.dados === undefined || envelope.dados === null) {
    throw new ApiError(`Resposta inesperada do servidor ao ${what}.`, 500);
  }
  return envelope.dados;
}

async function listPage<T>(path: string, params: ListParams): Promise<Page<T>> {
  const res = await http.get<Page<T>>(path, {
    page: params.page,
    pageSize: params.pageSize,
    field: params.field,
    order: params.order,
    search: params.search?.trim() || undefined,
  });
  return unwrap(res, 'listar');
}

async function create<TBody, TResult>(
  path: string,
  body: TBody,
): Promise<{ data: TResult; message?: string }> {
  const res = await http.post<TResult>(path, body);
  return { data: unwrap(res, 'cadastrar'), message: res.mensagem };
}

/* ------------------------------- Auth -------------------------------- */

export const authApi = {
  /** POST /credentials/session — grava os cookies de sessão e devolve os dados do usuário. */
  async login(email: string, password: string): Promise<Session> {
    const res = await http.post<Session>(
      '/credentials/session',
      { email, password },
      { skipRefresh: true },
    );
    return unwrap(res, 'entrar');
  },

  /** GET /credentials/session/me — valida a sessão atual. */
  async me(): Promise<Session> {
    const res = await http.get<Session>('/credentials/session/me');
    return unwrap(res, 'validar a sessão');
  },

  /** DELETE /credentials/session */
  async logout(): Promise<void> {
    await http.delete<void>('/credentials/session');
  },
};

/* ------------------------------ Usuários ------------------------------ */

export const usersApi = {
  list: (params: ListParams) => listPage<User>('/user', params),
  create: (payload: UserCreatePayload) => create<UserCreatePayload, User>('/user', payload),
};

/* -------------------------------- Roles ------------------------------- */

export const rolesApi = {
  list: (params: ListParams) => listPage<Role>('/roles', params),
  create: (payload: RoleCreatePayload) => create<RoleCreatePayload, Role>('/roles', payload),
};

/* ------------------------------ Recursos ------------------------------ */

export const resourcesApi = {
  list: (params: ListParams) => listPage<Resource>('/resources', params),
  create: (payload: ResourceCreatePayload) =>
    create<ResourceCreatePayload, Resource>('/resources', payload),
};

/* ----------------------------- Permissões ----------------------------- */

export const permissionsApi = {
  list: (params: ListParams) => listPage<Permission>('/permissions', params),
  create: (payload: PermissionCreatePayload) =>
    create<PermissionCreatePayload, Permission>('/permissions', payload),
};

/* ------------------------------- Contatos ------------------------------ */

export const contactsApi = {
  list: (params: ListParams) => listPage<Contact>('/contacts', params),
};

/** Carrega até 100 itens (limite do Pageable no back-end) para alimentar seletores. */
export async function loadAllRoles(): Promise<Role[]> {
  return (await rolesApi.list({ page: 1, pageSize: 100 })).content;
}

export async function loadAllResources(): Promise<Resource[]> {
  return (await resourcesApi.list({ page: 1, pageSize: 100 })).content;
}
