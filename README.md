# Museu Admin — Gestão de Usuários

App mobile (React Native + Expo + TypeScript) do módulo de **Gestão de Usuários** do Museu Virtual de Birigui,
com um **back-end local** próprio (Node, sem dependências) que guarda os dados em arquivo.

```
back/    servidor local: node server.js      (porta 8000)
front/   app Expo: npx expo start            (abra no celular com o Expo Go)
```

## Como rodar

Use **dois terminais** e deixe os dois abertos.

**1. Back local**
```bash
cd back
node server.js          # precisa do Node 18+ (ou: npm start)
```
Teste no navegador do celular: `http://IP-DO-COMPUTADOR:8000/`. Deve aparecer uma mensagem de texto.
Se não abrir, libere o Node.js no firewall do Windows em redes privadas.

**2. App**
```bash
cd front
npm install
cp .env.example .env     # no Windows: copy .env.example .env
# edite o .env e coloque o IP do computador em EXPO_PUBLIC_API_URL
npx expo start -c
```
Escaneie o QR code com o Expo Go. O celular e o computador precisam estar na **mesma rede Wi-Fi**
(se a rede isolar os aparelhos, use o hotspot do celular).
Não aperte `a` no terminal do Expo: isso tenta abrir um emulador Android.

O IP do computador aparece em `ipconfig` (Windows) ou `ifconfig` (macOS/Linux).
Depois de mudar o `.env`, reinicie com `npx expo start -c`.

## Logins de teste

| E-mail | Senha | Resultado |
|---|---|---|
| `admin@museu.com` | `Admin@123` | Administrador: entra no app |
| `visitante@museu.com` | `Visita@123` | Sem perfil administrativo: acesso bloqueado |

## O que o app faz

| Área | Listar (busca + paginação) | Cadastrar | Editar | Excluir |
|---|---|---|---|---|
| Usuários | sim | sim | sim (senha opcional, ativo/inativo) | sim |
| Roles | sim | sim | sim | sim |
| Recursos | sim | sim | sim | sim |
| Permissões (role × recurso × ação) | sim | sim | sim | sim |
| Contatos | sim | não (chegam do site) | não | sim |

Para editar, toque no item da lista; o botão de excluir fica dentro da tela de edição e pede confirmação.

## Regras do back local

- Perfis `Super Administrador` e `Administrador` são administrativos e **não podem ser renomeados nem excluídos**.
- Uma role atribuída a usuários não pode ser excluída. Excluir uma role ou um recurso remove as permissões ligadas a ele.
- Não é possível excluir, desativar ou tirar o perfil administrativo da própria conta, nem deixar o sistema sem administrador ativo.
- E-mail, nome de usuário, nome de role, nome de recurso e permissão (role + recurso + ação) não podem se repetir.
- Senha: 6 a 20 caracteres com maiúscula, minúscula, número e símbolo (`@#$%^&+=!`). Fica guardada com hash (scrypt).
- A sessão usa cookies HttpOnly. Reiniciar o back local encerra as sessões (é preciso entrar de novo).

## Dados

Os dados ficam em `back/data.json` (criado na primeira execução) e permanecem entre reinicializações.
Para voltar aos dados de exemplo, pare o back local e apague o `data.json`.
Se o arquivo for corrompido, o servidor guarda uma cópia em `data.json.bak` e recria os dados iniciais.

## Estrutura do app (`front/src`)

```
api/         http.ts (fetch + cookies + renovação de sessão), errors.ts, services.ts
auth/        AuthContext (login, logout, restauração da sessão, checagem de perfil admin)
components/  Button, TextField, ChoiceGroup, SelectField, SwitchField, Card/Tag, ListScreen, Feedback, StateViews
hooks/       usePaginatedList, useDebouncedValue
navigation/  abas inferiores + pilhas lista → formulário
screens/     login, users, roles, resources, permissions, contacts
theme/       cores e tipografia do Design System do museu
utils/       validation, format, fieldErrors, confirm
```

## Requisitos da proposta

| Requisito | Onde |
|---|---|
| RF01 lista de usuários com busca e paginação | `screens/users/UserListScreen` + `components/ListScreen` |
| RF02 cadastro de usuário com validação | `screens/users/UserFormScreen` + `utils/validation` |
| RF03/RF04 roles | `screens/roles/*` |
| RF05/RF06 recursos | `screens/resources/*` |
| RF07/RF08 permissões | `screens/permissions/*` |
| RF09 contatos | `screens/contacts/ContactListScreen` |
| RF10 mensagens de sucesso, erro e carregamento | `components/Feedback`, `components/StateViews` |
| RF11 navegação entre telas | `navigation/ModuleTabs` |
| RF12 acesso só para administrador autenticado | `auth/AuthContext` + `navigation/RootNavigator` |
| RN03 responsivo | layouts flexíveis |
| RN04 identidade visual | `theme/theme.ts` |
| RN05 acessibilidade | papéis e rótulos de acessibilidade, alvos de toque de 48 dp, contraste, anúncios para leitor de tela |
| RN06 paginação | `hooks/usePaginatedList` (10 por página) |
| RN07 senhas protegidas | campo com ocultar/mostrar; senha nunca é guardada no app nem exibida |
| RN08 componentes reutilizáveis | `components/` |

## Problemas comuns

- **"Sem conexão com o servidor":** o celular não alcança o IP do `.env`. Abra `http://IP:8000/` no navegador do celular.
- **Erro `adb` / Android SDK:** você apertou `a`. Rode só `npx expo start` e escaneie o QR code.
- **App abre e volta para o login:** o back local foi reiniciado (sessões são em memória). Entre de novo.
- **Mudei o `.env` e nada mudou:** reinicie com `npx expo start -c`.
