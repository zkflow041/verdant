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
- `VERDANT_ADMIN_USERNAME`: opcionalmente identifica a conta ativa que deve receber o papel `admin` no bootstrap. Configure-o no ambiente privado da hospedagem para determinar explicitamente a pessoa administradora.
- `VERDANT_INTEGRATION_ENCRYPTION_KEY`: chave AES-256-GCM privada (32 bytes em base64 ou 64 caracteres hexadecimais), necessária para guardar segredo de OAuth/token. Gere-a fora do repositório, por exemplo com `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`, e mantenha backup seguro; sem a chave, segredos salvos não poderão ser recuperados.
- `PUBLIC_BASE_URL`: origem pública usada nos links e metadados de compartilhamento. O padrão oficial é `https://www.verdantcwb.com`.
- `TRUST_PROXY_HOPS`: permanece `0` por padrão, então `X-Forwarded-For` não pode escolher o IP usado nos limites de tentativas. Configure apenas o número de proxies reversos controlados pela hospedagem, depois de confirmar a cadeia de cabeçalhos.
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` e `DB_PASSWORD`: configure todos para usar MySQL. Sem eles, os dados ficam em arquivos JSON no diretório `storage/`.

Mantenha `storage/` em volume persistente. O modo JSON pressupõe uma instância Node; use MySQL se executar múltiplas instâncias. O servidor cria arquivos e tabelas ausentes na primeira execução, mas preserva arquivos JSON ilegíveis e retorna erro em vez de substituí-los pelo seed.

O menu **Verdant · Operação → Publicações da semana** abre o calendário de conteúdo de segunda a domingo. Administradores e operadores podem cadastrar e editar título interno, arte PNG/JPEG/WebP (até 12 MB), legenda, status e observações; a equipe também pode consultar semanas anteriores. Os metadados são gravados em `storage/social-posts.json` (ou em `verdant_app_data` quando MySQL está configurado). As artes ficam em `storage/social-artworks/`, servidas somente por endpoint autenticado; não são publicadas como arquivos estáticos. `VERDANT_SOCIAL_POSTS_FILE` e `VERDANT_SOCIAL_ARTWORKS_DIR` permitem configurar os caminhos. Em produção, mantenha os arquivos em volume persistente fora do diretório substituído pelo deploy; para Hostinger, configure `VERDANT_SOCIAL_ARTWORKS_DIR` com um caminho absoluto sob `~/verdant-data/social-artworks` (por exemplo, `/home/USUARIO/verdant-data/social-artworks`) e crie a pasta com permissão de escrita para o Node. Se não usar MySQL, configure `VERDANT_SOCIAL_POSTS_FILE` para um JSON persistente, por exemplo `/home/USUARIO/verdant-data/social-posts.json`. Operadores têm leitura e edição; o papel Consulta (`viewer`) pode consultar, mas não alterar.

As sessões usam cookies `HttpOnly`, `SameSite=Lax` e `Secure` em produção. A validade é de 12 horas ou 30 dias quando “manter conectado” está selecionado. Os registros de sessão sobrevivem a reinicializações: ficam no MySQL quando configurado ou em `storage/sessions.json`, com o token armazenado como hash. Faça backup de `storage/` ou do banco antes de atualizar o servidor.

As gravações do estado incluem uma revisão crescente. Quando duas telas tentam salvar a mesma revisão, a API responde `409` e devolve a versão atual em vez de descartar silenciosamente a edição concorrente.

## Papéis e permissões

As contas usam os papéis `admin`, `operator` e `viewer`. Administradores podem gerenciar usuários e papéis; Operação pode alterar agenda, formulários, profissionais, publicações, importar clientes, gerenciar tarefas e usar o chat interno; Consulta acessa dados e exportações sem permissão para alterar dados ou preferências, e pode consultar as publicações sem editá-las. Preferências pessoais são editáveis por `admin` e `operator`. As permissões são verificadas pelo servidor em cada endpoint; ocultar uma opção na interface não substitui essa verificação. O chat interno verifica mensagens a cada 10 segundos enquanto o painel está aberto; o aviso visual é automático e o som é opcional, ativado pelo usuário no próprio chat.

Os endpoints públicos de leitura dos formulários e envio de inscrições permanecem sem login para permitir inscrição de clientes; o servidor valida formulário habilitado, período de abertura e campos antes de aceitar cada envio.

Contas novas criadas no painel recebem `operator` por padrão. A conta configurada no servidor (`VERDANT_USERS_JSON`) com e-mail `brn@scopedeal.com.br` ou usuário `eibrnof` é a identidade Admin Master/DEV: sempre tem todos os privilégios (`admin`), não aparece na lista da equipe/atribuições/chat e não pode ser editada nem reivindicada pelo painel. Ela precisa existir com `passwordHash` no ambiente (ou no arquivo de equipe); nenhuma credencial é criada pelo código. Para compatibilidade com contas antigas sem papel, defina `VERDANT_ADMIN_USERNAME` para escolher a conta administradora; se não estiver definido e ainda não houver um administrador ativo explícito, a primeira conta ativa legada sem papel na ordem de configuração recebe `admin`, e as demais contas legadas recebem `viewer`. Contas com papéis explícitos mantêm esses papéis. Preserve ao menos uma conta administradora ativa e configure explicitamente `VERDANT_ADMIN_USERNAME` em produção para evitar depender da ordem de contas legadas.

Na tela **Apps**, administradores podem guardar o ID do Meta Pixel, destinos de contato e credenciais para configuração futura. Esses dados não ativam Pixel, rastreamento, atalhos ou conexões nesta versão. Segredos OAuth/tokens são criptografados no servidor e nunca devolvidos pela API; Gmail e Telegram ainda exigem fluxos de autorização antes de qualquer sincronização ou envio.

## Publicação

Publique como aplicação Node.js:

1. Instale as dependências com `npm ci`.
2. Gere os arquivos com `npm run build`.
3. Inicie `node server.mjs` (ou `npm start`) e configure `PORT` conforme a plataforma.
4. Mantenha `storage/` persistente ou configure MySQL, além das variáveis privadas de autenticação.

### Hostinger Node.js

Configure o app para usar Node.js 22, `NODE_ENV=production`, build `npm run build`, diretório estático `dist` e entry file `server.mjs` (o comando de start do projeto é `npm start`). Configure `PUBLIC_BASE_URL=https://www.verdantcwb.com` para que links e metadados dos formulários usem o domínio oficial. Configure o MySQL com `DB_HOST`, `DB_NAME`, `DB_USER` e `DB_PASSWORD`; `DB_PORT` é opcional e usa `3306` por padrão. O servidor cria automaticamente `verdant_app_data` e a chave `social_posts`; não é necessária migration manual. No primeiro boot com MySQL, se a chave ainda não existir e o arquivo JSON legado estiver presente, os metadados são importados de `VERDANT_SOCIAL_POSTS_FILE` ou de `storage/social-posts.json`, sem substituir uma chave já existente no banco. Se o arquivo não existir, nenhuma chave vazia é criada antes de haver uma publicação; isso permite configurar a migração posteriormente sem bloquear o primeiro boot.

Os deploys Hostinger usam um novo diretório `hbuilds/versions/{build-id}` e atualizam `hbuilds/current`; `public_html` e os diretórios de build são substituídos. Em produção, o servidor exige que `VERDANT_SOCIAL_ARTWORKS_DIR` seja um caminho absoluto fora do diretório do build, para evitar gravar uploads em uma versão descartável. Crie `~/verdant-data/social-artworks` fora de `hbuilds/` e `public_html` e configure essa variável com o caminho absoluto real. Configure `PUBLIC_BASE_URL=https://www.verdantcwb.com` no hPanel para canonical, previews e links de compartilhamento usarem o domínio oficial. Se optar pelo armazenamento JSON, também configure `VERDANT_SOCIAL_POSTS_FILE` para um arquivo persistente fora dos diretórios do deploy; essa configuração também é exigida em produção sem MySQL. Se já houver publicações, antes do primeiro boot com o novo deploy faça backup do JSON, configure `VERDANT_SOCIAL_POSTS_FILE` para apontar para sua cópia persistente (mesmo ao migrar para MySQL) e copie as artes existentes para o diretório persistente; a importação dos metadados para MySQL ocorre automaticamente se a chave ainda não existir, mas a cópia das imagens é manual. Não remova nem recrie o diretório persistente ao publicar uma nova versão. Os caminhos e valores privados devem ser cadastrados em **hPanel → Environment variables**, não no Git.

Hospedagem apenas estática (por exemplo, publicar `dist/` em um CDN sem iniciar `server.mjs`) não fornece login, API nem gravação de dados. O arquivo `netlify.toml` oferece somente o fallback de navegação SPA; não substitui o servidor da aplicação.

## Integrações

As áreas Google Analytics e Meta/Instagram informam que ainda não há conexão e não exibem métricas de demonstração. Para ativá-las, será necessário configurar credenciais e permissões aprovadas para as contas correspondentes.

## Verificações

```bash
npm test
npm run test:server
npm run build
npm run lint
```

`npm test` executa os testes de interface em navegador; `npm run test:server` executa os testes Node da API e dos metadados públicos. O workflow de GitHub Actions executa as verificações configuradas em cada pull request e em atualizações da branch principal.
