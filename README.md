# EstudosCSharp: EF Core em 14 dias

Site de estudos com o mesmo formato do [estudos-algoritmos](https://github.com/euKauatf/estudos-algoritmos), feito em **React + Vite + TypeScript** com uma **API ASP.NET Core** para login e progresso.

O plano tem 14 dias, de 6h ou mais cada:

| Dias | Assunto |
|---|---|
| 1 | C# para quem vem do TypeScript |
| 2 a 8 | EF Core: DbContext, mapeamento, relacionamentos, consultas, rastreamento, migrations |
| 9 e 10 | Clean Architecture: camadas, DI, domínio rico, casos de uso, DTOs, testes |
| 11 e 12 | ASP.NET Core Web API e consumo pelo React |
| 13 e 14 | Transações, concorrência, recursos do banco, SQL próprio e a entrega final |

Cada dia tem um roteiro de horários, a lição (Markdown), um teste rápido, as aulas correspondentes do curso do Macoratti, leituras e as tarefas do projeto **OficinaPro**. As tarefas trazem só requisitos e critérios de aceite, sem solução. Sete dias têm uma visualização passo a passo ("Veja funcionando").

## Estrutura

```text
api/                     ASP.NET Core 10 (Minimal API) + EF Core
  Program.cs             login por cookie, rate limit, progresso, fallback para o site
  Dados/                 EstudosContext, seed de usuários, conversão do DATABASE_URL
  Endpoints/             /api/auth/* e /api/progresso/*
web/                     React 19 + Vite 6 + Tailwind 4
  src/trilhas/efcore-14-dias/
    dias/diaNN.ts        dados de cada dia (roteiro, quiz, tarefas, glossário)
    licoes/dia-NN.md     a lição de cada dia
    visualizacoes/       os "Veja funcionando"
```

## Rodando localmente

Requisitos: .NET SDK 10 e Node 20+.

```bash
cd api
dotnet run --launch-profile http
```

A API sobe em `http://localhost:5090` e cria o `estudos.db` (SQLite) na primeira execução, com os usuários de `UsuariosIniciais` do `appsettings.json`.

Em outro terminal:

```bash
cd web
npm install
npm run dev
```

O site abre no Vite e repassa `/api` para a porta 5090. As senhas iniciais estão em `SENHAS-INICIAIS.local.txt`, que fica fora do git.

### Trocar ou criar senha

```bash
cd api
dotnet run --no-launch-profile -- --hash "novaSenha"
```

Copie o hash para `UsuariosIniciais` no `appsettings.json`. O seed só cria usuários que ainda não existem: para trocar a senha de alguém, apague a linha dele no banco ou o `estudos.db` inteiro.

## Build e um só servidor

`npm run build` (na pasta `web`) gera o site em `api/wwwroot`, e a API passa a servir front e API juntos na porta 5090.

## Hospedagem

Mesmo esquema do site original: a API vai num container (o `api/Dockerfile` está pronto para o Render) com PostgreSQL informado na variável `DATABASE_URL`, e o front pode ir para a Vercel (com `VERCEL` definido, o build sai em `web/dist`). Para isso, falta criar um `vercel.json` com o rewrite de `/api/*` para a URL da API, porque o cookie de login é `SameSite=Strict` e precisa da mesma origem.

## Adicionando ou editando um dia

1. Lição em `licoes/dia-NN.md`. Títulos `##` viram o índice da lição; caixas com `:::frontend`, `:::atencao`, `:::dica`, `:::curso`, `:::resumo` e `:::pratica`; blocos de código aceitam um título depois da linguagem (```` ```csharp Program.cs ````).
2. Dados em `dias/diaNN.ts`, registrados em `dias/index.ts`.
3. Visualização (opcional) em `visualizacoes/`, registrada em `visualizacoes/index.ts` com o número do dia.
4. `npm run typecheck` antes de publicar.
