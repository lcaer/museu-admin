import type { Permission, Resource, Role, User } from '../types/api';

/** Os formulários servem para cadastrar (sem parâmetro) e editar (com o item). */
export type UsersStackParams = { UserList: undefined; UserForm: { user?: User } | undefined };
export type RolesStackParams = { RoleList: undefined; RoleForm: { role?: Role } | undefined };
export type ResourcesStackParams = {
  ResourceList: undefined;
  ResourceForm: { resource?: Resource } | undefined;
};
export type PermissionsStackParams = {
  PermissionList: undefined;
  PermissionForm: { permission?: Permission } | undefined;
};
export type ContactsStackParams = { ContactList: undefined };

export type TabParams = {
  UsersTab: undefined;
  RolesTab: undefined;
  ResourcesTab: undefined;
  PermissionsTab: undefined;
  ContactsTab: undefined;
};
