# Museu Admin — Front-end de demonstração

Esta versão serve **somente para visualizar e navegar pelo front-end**. O aplicativo não precisa do servidor/backend.

## Como executar

Requisitos: Node.js LTS e npm.

```bash
npm install
npx expo start -c
```

Abra pelo Expo Go ou emulador, conforme seu ambiente.

## O que foi alterado para a demonstração

- Login ignorado: o aplicativo entra diretamente como Administrador Demo.
- As listagens usam dados fictícios locais.
- Os cadastros de usuários, roles, recursos e permissões funcionam apenas em memória durante a execução.
- Nenhuma operação é enviada ao servidor e nenhum dado é gravado no banco.
- O back-end não precisa estar ligado.

Os dados locais voltam aos exemplos originais quando o aplicativo é reiniciado.

## Telas disponíveis

- Usuários (listagem e cadastro)
- Roles (listagem e cadastro)
- Recursos (listagem e cadastro)
- Permissões (listagem e cadastro)
- Contatos (listagem)

## Observação

Esta é uma configuração temporária de demonstração. Não utilize este modo em produção.
