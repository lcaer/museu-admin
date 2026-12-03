import type {
  Contact, ListParams, Page, Permission, PermissionCreatePayload, Resource,
  ResourceCreatePayload, Role, RoleCreatePayload, Session, User, UserCreatePayload,
} from '../types/api';

/** Dados locais de demonstração. Nenhuma função deste arquivo acessa a rede. */
let roles: Role[] = [
  { idRoles: 1, nomeRoles: 'Super Administrador' },
  { idRoles: 2, nomeRoles: 'Administrador' },
  { idRoles: 3, nomeRoles: 'Curador' },
  { idRoles: 4, nomeRoles: 'Atendente' },
];
let resources: Resource[] = [
  { idResources: 1, nomeResources: 'Usuários' },
  { idResources: 2, nomeResources: 'Roles' },
  { idResources: 3, nomeResources: 'Recursos' },
  { idResources: 4, nomeResources: 'Permissões' },
  { idResources: 5, nomeResources: 'Contatos' },
  { idResources: 6, nomeResources: 'Acervo' },
];
let users: User[] = [
  { idUsuario: 1, firstName: 'Mariana', lastName: 'Oliveira', username: 'mariana.oliveira', active: true, roles: [roles[0]] },
  { idUsuario: 2, firstName: 'Carlos', lastName: 'Santos', username: 'carlos.santos', active: true, roles: [roles[1]] },
  { idUsuario: 3, firstName: 'Ana', lastName: 'Costa', username: 'ana.costa', active: true, roles: [roles[2]] },
  { idUsuario: 4, firstName: 'Pedro', lastName: 'Lima', username: 'pedro.lima', active: false, roles: [roles[3]] },
];
let permissions: Permission[] = [
  { idPermissions: 1, role: roles[0], resource: resources[0], action: 'create', possession: 'any' },
  { idPermissions: 2, role: roles[1], resource: resources[1], action: 'read', possession: 'any' },
  { idPermissions: 3, role: roles[2], resource: resources[5], action: 'update', possession: 'any' },
  { idPermissions: 4, role: roles[3], resource: resources[4], action: 'read', possession: 'own' },
];
const contacts: Contact[] = [
  { idContact: 1, firstName: 'João', lastName: 'Ferreira', phone: '(11) 98888-1234', email: 'joao@email.com', message: 'Gostaria de saber os horários de visitação aos finais de semana.', agreedToPrivacy: true, createdAt: '2026-11-28T14:30:00.000Z' },
  { idContact: 2, firstName: 'Beatriz', lastName: 'Almeida', phone: '(18) 97777-4321', email: 'beatriz@email.com', message: 'O museu possui visitas guiadas para escolas?', agreedToPrivacy: true, createdAt: '2026-11-30T10:15:00.000Z' },
  { idContact: 3, firstName: 'Lucas', lastName: 'Mendes', phone: '(18) 96666-9876', email: 'lucas@email.com', message: 'Tenho interesse em contribuir com o acervo histórico.', agreedToPrivacy: true, createdAt: '2026-12-01T09:00:00.000Z' },
];

function pageOf<T>(source: T[], params: ListParams): Page<T> {
  const pageSize = Math.max(1, params.pageSize ?? 10);
  const page = Math.max(1, params.page ?? 1);
  const search = params.search?.trim().toLocaleLowerCase('pt-BR');
  const filtered = search ? source.filter((item) => JSON.stringify(item).toLocaleLowerCase('pt-BR').includes(search)) : source;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  return {
    content: filtered.slice((page - 1) * pageSize, page * pageSize),
    totalPages, totalElements: filtered.length, pageSize, page,
    lastPage: totalPages, fields: params.field ?? '', order: params.order ?? 'ASC',
  };
}
const result = <T,>(data: T, message: string) => Promise.resolve({ data, message });

export const authApi = {
  login: async (_email: string, _password: string): Promise<Session> => ({ idUsuario: 0, email: 'demo@museu.local', username: 'Administrador Demo', roles: ['Administrador'] }),
  me: async (): Promise<Session> => ({ idUsuario: 0, email: 'demo@museu.local', username: 'Administrador Demo', roles: ['Administrador'] }),
  logout: async (): Promise<void> => undefined,
};

export const usersApi = {
  list: async (params: ListParams) => pageOf(users, params),
  create: async (payload: UserCreatePayload) => {
    const created: User = { idUsuario: Math.max(0, ...users.map((u) => u.idUsuario)) + 1, firstName: payload.firstName, lastName: payload.lastName, username: payload.username, active: true, roles: roles.filter((r) => payload.roleIds.includes(r.idRoles)) };
    users = [created, ...users];
    return result(created, 'Usuário adicionado apenas nesta demonstração.');
  },
};
export const rolesApi = {
  list: async (params: ListParams) => pageOf(roles, params),
  create: async (payload: RoleCreatePayload) => {
    const created = { idRoles: Math.max(0, ...roles.map((r) => r.idRoles)) + 1, nomeRoles: payload.nomeRoles };
    roles = [...roles, created];
    return result(created, 'Role adicionada apenas nesta demonstração.');
  },
};
export const resourcesApi = {
  list: async (params: ListParams) => pageOf(resources, params),
  create: async (payload: ResourceCreatePayload) => {
    const created = { idResources: Math.max(0, ...resources.map((r) => r.idResources)) + 1, nomeResources: payload.nomeResources };
    resources = [...resources, created];
    return result(created, 'Recurso adicionado apenas nesta demonstração.');
  },
};
export const permissionsApi = {
  list: async (params: ListParams) => pageOf(permissions, params),
  create: async (payload: PermissionCreatePayload) => {
    const role = roles.find((r) => r.idRoles === payload.role.idRoles);
    const resource = resources.find((r) => r.idResources === payload.resource.idResources);
    if (!role || !resource) throw new Error('Selecione uma role e um recurso válidos.');
    const created: Permission = { idPermissions: Math.max(0, ...permissions.map((p) => p.idPermissions)) + 1, role, resource, action: payload.action, possession: 'any' };
    permissions = [...permissions, created];
    return result(created, 'Permissão adicionada apenas nesta demonstração.');
  },
};
export const contactsApi = { list: async (params: ListParams) => pageOf(contacts, params) };
export async function loadAllRoles(): Promise<Role[]> { return [...roles]; }
export async function loadAllResources(): Promise<Resource[]> { return [...resources]; }
