# Central Verdant

Painel interno e formulários públicos da Verdant CWB. A interface usa React, TypeScript, Vite e TanStack Router. O servidor Node.js fornece autenticação, API, persistência e páginas dos formulários.

## Desenvolvimento local

Requisitos: Node.js 22 e npm.

```bash
npm ci
npm run dev
```

O Vite serve a interface durante o desenvolvimento. Para testar a API e a autenticação, configure as variáveis abaixo e execute o servidor Node depois de gerar o build:

```bash
npm run build
npm start
```

O servidor escuta a porta `PORT` (padrão `3000`) e serve os arquivos compilados de `dist/`.

## Configuração

Copie `.env.example` para o ambiente privado da hospedagem e configure:

- `VERDANT_USERS_JSON`: contas iniciais. Gere um hash de senha com `npm run auth:hash`; não armazene senhas reais no repositório.
- `PUBLIC_BASE_URL`: origem pública usada nos links e metadados de compartilhamento. O padrão é `https://central.verdantcwb.com`.
- `TRUST_PROXY_HOPS`: permanece `0` por padrão, então `X-Forwarded-For` não pode escolher o IP usado nos limites de tentativas. Configure apenas o número de proxies reversos controlados pela hospedagem, depois de confirmar a cadeia de cabeçalhos.
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASSWORD`: configure todos para usar MySQL. Sem eles, os dados ficam em arquivos JSON no diretório `storage/`.

Mantenha `storage/` em volume persistente. O modo JSON pressupõe uma instância Node; use MySQL se executar múltiplas instâncias. O servidor cria arquivos e tabelas ausentes na primeira execução, mas preserva arquivos JSON ilegíveis e retorna erro em vez de substituí-los pelo seed.

As sessões usam cookies `HttpOnly`, `SameSite=Lax` e `Secure` em produção. A validade é de 12 horas ou 30 dias quando “manter conectado” está selecionado. Os registros de sessão sobrevivem a reinicializações: ficam no MySQL quando configurado ou em `storage/sessions.json`, com o token armazenado como hash. Faça backup de `storage/` ou do banco antes de atualizar o servidor.

As gravações do estado incluem uma revisão crescente. Quando duas telas tentam salvar a mesma revisão, a API responde `409` e devolve a versão atual em vez de descartar silenciosamente a edição concorrente.

## Publicação

Publique como aplicação Node.js:

1. Instale as dependências com `npm ci`.
2. Gere os arquivos com `npm run build`.
3. Inicie `node server.mjs` (ou `npm start`) e configure `PORT` conforme a plataforma.
4. Mantenha `storage/` persistente ou configure MySQL, além das variáveis privadas de autenticação.

Hospedagem apenas estática (por exemplo, publicar `dist/` em um CDN sem iniciar `server.mjs`) não fornece login, API nem gravação de dados. O arquivo `netlify.toml` oferece somente o fallback de navegação SPA; não substitui o servidor da aplicação.

## Integrações

As áreas Google Analytics e Meta/Instagram informam que ainda não há conexão e não exibem métricas de demonstração. Para ativá-las, será necessário configurar credenciais e permissões aprovadas para as contas correspondentes.

## Verificações

```bash
npm run test:server
npm run build
npm run lint
```

O workflow de GitHub Actions executa essas verificações em cada pull request e em atualizações da branch principal. `npm test` ainda chama a suíte antiga de interface; ela usa seletores em inglês que não correspondem aos rótulos atuais em português e precisa ser alinhada antes de voltar a ser uma etapa de CI.
