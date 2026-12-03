# Museu Admin — Gestão de Usuários (React Native)

App mobile (Expo + TypeScript) do módulo de **Gestão de Usuários** do Museu Virtual de Birigui.
Consome a API NestJS `nest_museu` (prefixo `/api/v1`).

## Como rodar

```bash
# 1. Crie o projeto Expo (o template já traz tsconfig e dependências base)
npx create-expo-app@latest museu-admin --template blank-typescript
cd museu-admin

# 2. Copie para dentro dele:  App.tsx (substitui o existente), src/, app.json, .env.example

# 3. Instale as dependências (o `expo install` escolhe as versões compatíveis com o seu SDK)
npx expo install @react-navigation/native @react-navigation/native-stack \
  @react-navigation/bottom-tabs react-native-screens react-native-safe-area-context \
  @expo/vector-icons @expo-google-fonts/inter expo-font expo-status-bar

# 4. Configure a URL da API
cp .env.example .env      # ajuste EXPO_PUBLIC_API_URL

# 5. Suba o back-end (nest_museu) e rode o app
npx expo start
```

> A API autentica por **cookies HttpOnly** (`Authentication` / `Refresh`). No React Native o
> `fetch` com `credentials: 'include'` usa o cookie jar nativo, então não há token em JS.
> Teste o login primeiro em um emulador/aparelho real contra a sua API.

## Estrutura

```
App.tsx                     providers (safe area, feedback, auth) + navegação
src/
  api/        http.ts (fetch + cookies + renovação de sessão no 401), errors.ts, services.ts
  auth/       AuthContext (login, logout, restauração de sessão, checagem de perfil admin)
  components/ Button, TextField, ChoiceGroup, SelectField, Card/Tag, ListScreen, Feedback, StateViews
  hooks/      usePaginatedList, useDebouncedValue
  navigation/ abas (RF11) + pilhas de lista → formulário
  screens/    login, users, roles, resources, permissions, contacts
  theme/      cores/tipografia do Design System do museu
  utils/      validation (espelha os DTOs), format, fieldErrors
```

## Rastreabilidade

| Requisito | Onde |
|---|---|
| RF01 lista de usuários c/ busca e paginação | `screens/users/UserListScreen` + `components/ListScreen` |
| RF02 cadastro de usuário c/ validação | `screens/users/UserFormScreen` + `utils/validation` |
| RF03/RF04 roles (lista/cadastro) | `screens/roles/*` |
| RF05/RF06 recursos (lista/cadastro) | `screens/resources/*` |
| RF07/RF08 permissões (lista/cadastro) | `screens/permissions/*` |
| RF09 lista de contatos | `screens/contacts/ContactListScreen` |
| RF10 mensagens de sucesso/erro/carregamento | `components/Feedback`, `StateViews` |
| RF11 navegação entre telas | `navigation/ModuleTabs` (barra inferior) |
| RF12 acesso só para admin autenticado | `auth/AuthContext` (`hasAdminRole`) + `RootNavigator` |
| RN03 responsivo | layouts flexíveis, sem larguras fixas |
| RN04 identidade visual | `theme/theme.ts` (ferrugem, mostarda, bege, oliva, Inter) |
| RN05 acessibilidade | roles/labels/estados de acessibilidade, alvo de toque ≥ 48dp, contraste AA, anúncios para leitor de tela |
| RN06 paginação | `usePaginatedList` (10 por página) |
| RN07 senhas | campo com ocultar/mostrar, nunca persistida nem logada; só trafega no POST |
| RN08 componentes reutilizáveis | `components/` |

## Pontos de atenção no back-end (verificados lendo `nest_museu`)

1. **Rotas sem autenticação.** Os controllers de `user`, `roles`, `resources`, `permissions` e
   `contacts` não têm `@UseGuards(...)`; só `school/student` e parte de `email` usam
   `JwtAuthenticationGuard`. O app restringe o acesso a admins (RF12), mas isso só vale
   no cliente: qualquer pessoa que conheça a URL consegue chamar essas rotas. Recomenda-se
   aplicar `JwtAuthenticationGuard` e uma checagem de role/permissão nesses controllers.
2. **Cadastro de permissão pode ser rejeitado.** `PermissionsRequest.action` exige 8–20
   caracteres, mas o enum `Action` tem `create/read/update/delete` (4–6 caracteres). Além disso,
   `role` e `resource` não têm decorators do class-validator, e o `ValidationPipe` global usa
   `forbidNonWhitelisted: true`. Se o `POST /permissions` devolver 422, o problema está nesses DTOs.
3. **Nomes de role/recurso:** `nomeRoles` e `nomeResources` exigem no mínimo 8 caracteres — e o
   perfil padrão "Usuário" tem 7. O app valida o mesmo mínimo no formulário.
4. **Erros de validação (422):** o `exceptionFactory` do `main.ts` devolve
   `[{ campo, mensagens }]`, mas o filtro `UnprocesseableEntityExceptionFilter` espera
   `{ property, constraints }`, então `dados` pode vir vazio. O app lê os dois formatos, mas a
   mensagem por campo só aparece se o servidor a enviar.
5. **Busca e ordenação:** o app só envia `page`, `pageSize` e `search`. Confirme que os serviços
   de roles, resources, permissions e contacts aplicam `search`.
6. **`firstName`/`lastName`** não têm `@Expose()` em `UsuarioResponse` e podem não vir na listagem;
   o app trata como opcionais.
