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
  UserUpdatePayload,
} from '../types/api';
import { ApiError } from './errors';
import { http } from './http';

function unwrap<T>(envelope: { dados?: T | null }, what: string): T {
  if (envelope.dados === undefined || envelope.dados === null) {
    throw new ApiError(`Resposta inesperada do servidor ao ${what}.`, 500);
  }
  return envelope.dados;
}

const messageOf = (m: unknown): string | undefined => (typeof m === 'string' ? m : undefined);

interface Saved<T> {
  data: T;
  message?: string;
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

async function create<TBody, TResult>(path: string, body: TBody): Promise<Saved<TResult>> {
  const res = await http.post<TResult>(path, body);
  return { data: unwrap(res, 'cadastrar'), message: messageOf(res.mensagem) };
}

async function update<TBody, TResult>(path: string, body: TBody): Promise<Saved<TResult>> {
  const res = await http.put<TResult>(path, body);
  return { data: unwrap(res, 'atualizar'), message: messageOf(res.mensagem) };
}

async function remove(path: string): Promise<{ message?: string }> {
  const res = await http.delete<null>(path);
  return { message: messageOf(res.mensagem) };
}

/* ------------------------------- Sessão -------------------------------- */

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

/* ------------------------------ Usuários ------------------------------- */

export const usersApi = {
  list: (params: ListParams) => listPage<User>('/user', params),
  create: (payload: UserCreatePayload) => create<UserCreatePayload, User>('/user', payload),
  update: (id: number, payload: UserUpdatePayload) =>
    update<UserUpdatePayload, User>(`/user/${id}`, payload),
  remove: (id: number) => remove(`/user/${id}`),
};

/* -------------------------------- Roles -------------------------------- */

export const rolesApi = {
  list: (params: ListParams) => listPage<Role>('/roles', params),
  create: (payload: RoleCreatePayload) => create<RoleCreatePayload, Role>('/roles', payload),
  update: (id: number, payload: RoleCreatePayload) =>
    update<RoleCreatePayload, Role>(`/roles/${id}`, payload),
  remove: (id: number) => remove(`/roles/${id}`),
};

/* ------------------------------ Recursos ------------------------------- */

export const resourcesApi = {
  list: (params: ListParams) => listPage<Resource>('/resources', params),
  create: (payload: ResourceCreatePayload) =>
    create<ResourceCreatePayload, Resource>('/resources', payload),
  update: (id: number, payload: ResourceCreatePayload) =>
    update<ResourceCreatePayload, Resource>(`/resources/${id}`, payload),
  remove: (id: number) => remove(`/resources/${id}`),
};

/* ----------------------------- Permissões ------------------------------ */

export const permissionsApi = {
  list: (params: ListParams) => listPage<Permission>('/permissions', params),
  create: (payload: PermissionCreatePayload) =>
    create<PermissionCreatePayload, Permission>('/permissions', payload),
  update: (id: number, payload: PermissionCreatePayload) =>
    update<PermissionCreatePayload, Permission>(`/permissions/${id}`, payload),
  remove: (id: number) => remove(`/permissions/${id}`),
};

/* ------------------------------- Contatos ------------------------------- */

export const contactsApi = {
  list: (params: ListParams) => listPage<Contact>('/contacts', params),
  remove: (id: number) => remove(`/contacts/${id}`),
};

/** Carrega até 100 itens para alimentar seletores. */
export async function loadAllRoles(): Promise<Role[]> {
  return (await rolesApi.list({ page: 1, pageSize: 100 })).content;
}

export async function loadAllResources(): Promise<Resource[]> {
  return (await resourcesApi.list({ page: 1, pageSize: 100 })).content;
}
