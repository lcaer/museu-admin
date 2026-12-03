import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { ContactListScreen } from '../screens/contacts/ContactListScreen';
import { PermissionFormScreen } from '../screens/permissions/PermissionFormScreen';
import { PermissionListScreen } from '../screens/permissions/PermissionListScreen';
import { ResourceFormScreen } from '../screens/resources/ResourceFormScreen';
import { ResourceListScreen } from '../screens/resources/ResourceListScreen';
import { RoleFormScreen } from '../screens/roles/RoleFormScreen';
import { RoleListScreen } from '../screens/roles/RoleListScreen';
import { UserFormScreen } from '../screens/users/UserFormScreen';
import { UserListScreen } from '../screens/users/UserListScreen';
import { colors, fonts } from '../theme/theme';
import { formScreenOptions, listScreenOptions, stackScreenOptions } from './stackOptions';
import type {
  ContactsStackParams,
  PermissionsStackParams,
  ResourcesStackParams,
  RolesStackParams,
  TabParams,
  UsersStackParams,
} from './types';

const Tab = createBottomTabNavigator<TabParams>();
const UsersStack = createNativeStackNavigator<UsersStackParams>();
const RolesStack = createNativeStackNavigator<RolesStackParams>();
const ResourcesStack = createNativeStackNavigator<ResourcesStackParams>();
const PermissionsStack = createNativeStackNavigator<PermissionsStackParams>();
const ContactsStack = createNativeStackNavigator<ContactsStackParams>();

function UsersNavigator() {
  return (
    <UsersStack.Navigator screenOptions={stackScreenOptions}>
      <UsersStack.Screen name="UserList" component={UserListScreen} options={listScreenOptions('Usuários')} />
      <UsersStack.Screen name="UserForm" component={UserFormScreen} options={formScreenOptions('Novo usuário')} />
    </UsersStack.Navigator>
  );
}

function RolesNavigator() {
  return (
    <RolesStack.Navigator screenOptions={stackScreenOptions}>
      <RolesStack.Screen name="RoleList" component={RoleListScreen} options={listScreenOptions('Roles')} />
      <RolesStack.Screen name="RoleForm" component={RoleFormScreen} options={formScreenOptions('Nova role')} />
    </RolesStack.Navigator>
  );
}

function ResourcesNavigator() {
  return (
    <ResourcesStack.Navigator screenOptions={stackScreenOptions}>
      <ResourcesStack.Screen name="ResourceList" component={ResourceListScreen} options={listScreenOptions('Recursos')} />
      <ResourcesStack.Screen name="ResourceForm" component={ResourceFormScreen} options={formScreenOptions('Novo recurso')} />
    </ResourcesStack.Navigator>
  );
}

function PermissionsNavigator() {
  return (
    <PermissionsStack.Navigator screenOptions={stackScreenOptions}>
      <PermissionsStack.Screen name="PermissionList" component={PermissionListScreen} options={listScreenOptions('Permissões')} />
      <PermissionsStack.Screen name="PermissionForm" component={PermissionFormScreen} options={formScreenOptions('Nova permissão')} />
    </PermissionsStack.Navigator>
  );
}

function ContactsNavigator() {
  return (
    <ContactsStack.Navigator screenOptions={stackScreenOptions}>
      <ContactsStack.Screen name="ContactList" component={ContactListScreen} options={listScreenOptions('Contatos')} />
    </ContactsStack.Navigator>
  );
}

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const TAB_ICONS: Record<keyof TabParams, IconName> = {
  UsersTab: 'people-outline',
  RolesTab: 'shield-checkmark-outline',
  ResourcesTab: 'cube-outline',
  PermissionsTab: 'key-outline',
  ContactsTab: 'mail-outline',
};

/** RF11 — barra de navegação entre as telas do módulo. */
export function ModuleTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11 },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarIcon: ({ color, size }) => (
          <Ionicons name={TAB_ICONS[route.name]} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="UsersTab" component={UsersNavigator} options={{ title: 'Usuários', tabBarAccessibilityLabel: 'Usuários' }} />
      <Tab.Screen name="RolesTab" component={RolesNavigator} options={{ title: 'Roles', tabBarAccessibilityLabel: 'Roles' }} />
      <Tab.Screen name="ResourcesTab" component={ResourcesNavigator} options={{ title: 'Recursos', tabBarAccessibilityLabel: 'Recursos' }} />
      <Tab.Screen name="PermissionsTab" component={PermissionsNavigator} options={{ title: 'Permissões', tabBarAccessibilityLabel: 'Permissões' }} />
      <Tab.Screen name="ContactsTab" component={ContactsNavigator} options={{ title: 'Contatos', tabBarAccessibilityLabel: 'Contatos' }} />
    </Tab.Navigator>
  );
}
