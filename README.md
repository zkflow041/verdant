# Shadcn Admin Dashboard

Admin Dashboard UI crafted with Shadcn and Vite. Built with responsiveness and accessibility in mind.

![alt text](public/images/shadcn-admin.png)

[![Sponsored by Clerk](https://img.shields.io/badge/Sponsored%20by-Clerk-5b6ee1?logo=clerk)](https://go.clerk.com/GttUAaK)

I've been creating dashboard UIs at work and for my personal projects. I always wanted to make a reusable collection of dashboard UI for future projects; and here it is now. While I've created a few custom components, some of the code is directly adapted from ShadcnUI examples.

> This is not a starter project (template) though. I'll probably make one in the future.

## Features

- Light/dark mode
- Responsive
- Accessible
- With built-in Sidebar component
- Global search command
- 10+ pages
- Extra custom components
- RTL support

<details>
<summary>Customized Components (click to expand)</summary>

This project uses Shadcn UI components, but some have been slightly modified for better RTL (Right-to-Left) support and other improvements. These customized components differ from the original Shadcn UI versions.

If you want to update components using the Shadcn CLI (e.g., `npx shadcn@latest add <component>`), it's generally safe for non-customized components. For the listed customized ones, you may need to manually merge changes to preserve the project's modifications and avoid overwriting RTL support or other updates.

> If you don't require RTL support, you can safely update the 'RTL Updated Components' via the Shadcn CLI, as these changes are primarily for RTL compatibility. The 'Modified Components' may have other customizations to consider.

### Modified Components

- scroll-area
- sonner
- separator

### RTL Updated Components

- alert-dialog
- calendar
- command
- dialog
- dropdown-menu
- select
- table
- sheet
- sidebar
- switch

**Notes:**

- **Modified Components**: These have general updates, potentially including RTL adjustments.
- **RTL Updated Components**: These have specific changes for RTL language support (e.g., layout, positioning).
- For implementation details, check the source files in `src/components/ui/`.
- All other Shadcn UI components in the project are standard and can be safely updated via the CLI.

</details>

## Tech Stack

**UI:** [ShadcnUI](https://ui.shadcn.com) (TailwindCSS + RadixUI)

**Build Tool:** [Vite](https://vitejs.dev/)

**Routing:** [TanStack Router](https://tanstack.com/router/latest)

**Type Checking:** [TypeScript](https://www.typescriptlang.org/)

**Linting/Formatting:** [ESLint](https://eslint.org/) & [Prettier](https://prettier.io/)

**Icons:** [Lucide Icons](https://lucide.dev/icons/), [Tabler Icons](https://tabler.io/icons) (Brand icons only)

**Auth (partial):** [Clerk](https://go.clerk.com/GttUAaK)

## Run Locally

Clone the project

```bash
  git clone https://github.com/satnaing/shadcn-admin.git
```

Go to the project directory

```bash
  cd shadcn-admin
```

Install dependencies

```bash
  pnpm install
```

Start the server

```bash
  pnpm run dev
```

## Sponsoring this project ❤️

If you find this project helpful or use this in your own work, consider [sponsoring me](https://github.com/sponsors/satnaing) to support development and maintenance. You can [buy me a coffee](https://buymeacoffee.com/satnaing) as well. Don’t worry, every penny helps. Thank you! 🙏

For questions or sponsorship inquiries, feel free to reach out at [satnaingdev@gmail.com](mailto:satnaingdev@gmail.com).

### Current Sponsor

- [Clerk](https://go.clerk.com/GttUAaK) - authentication and user management for the modern web

## Author

Crafted with 🤍 by [@satnaing](https://github.com/satnaing)

## License

Licensed under the [MIT License](https://choosealicense.com/licenses/mit/)
# Acesso seguro da Central Verdant

O login da equipe é validado no servidor por nome de usuário ou e-mail. Não há cadastro público nem senha padrão. As contas iniciais podem ser configuradas na variável privada `VERDANT_USERS_JSON` do ambiente de produção; não coloque essa variável em arquivos versionados.

Depois de entrar no painel, a equipe pode cadastrar novos acessos em **Equipe → Cadastrar usuário**. O formulário aceita e-mail de qualquer domínio, valida o formato, exige senha com pelo menos 12 caracteres e confere a confirmação. O servidor gera um hash scrypt e grava a conta em `storage/team-users.json`; a senha em texto aberto não é salva. Não é necessário criar um hash manual para esses novos usuários.

O cadastro dentro do painel exige uma sessão autenticada e não existe cadastro público. As contas novas ficam disponíveis para login pelo nome de usuário ou e-mail. Em Hostinger, confirme que a pasta `storage` é persistente entre reinicializações e implantações para manter os acessos criados.

Para configurar uma conta inicial manualmente, abra um terminal no projeto e execute `npm run auth:hash`. Digite a senha duas vezes; os caracteres não aparecem na tela. Use uma senha exclusiva com pelo menos 12 caracteres e configure a variável privada `VERDANT_USERS_JSON` como lista JSON:

```json
[
  { "username": "bruno", "passwordHash": "HASH_SCRYPT_GERADO_1" },
  { "username": "membro2", "passwordHash": "HASH_SCRYPT_GERADO_2" },
  { "username": "membro3", "passwordHash": "HASH_SCRYPT_GERADO_3" }
]
```

`username` e `passwordHash` são suficientes; o e-mail é opcional. Para manter compatibilidade com configurações antigas, contas que ainda tenham `email` sem `username` continuam podendo entrar pelo identificador anterior ao `@` ou pelo e-mail completo.

O servidor cria sessões em cookie `HttpOnly`, `Secure` em produção e `SameSite=Lax`, com validade de 12 horas e bloqueio temporário após cinco tentativas inválidas. As rotas privadas `/api/state` exigem sessão. Os formulários públicos usam `/api/public/forms/:slug`, que retorna apenas datas, regras e opções públicas necessárias; não retorna cadastros completos nem inscrições anteriores.

Para autenticação e gravação funcionarem, a Hostinger precisa executar `server.mjs` como aplicação Node.js com a pasta `dist` gerada pelo build. Uma publicação apenas estática não ativa a autenticação nem a API.
