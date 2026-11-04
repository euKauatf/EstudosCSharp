## O que é uma Web API

Até ontem, quem usava a OficinaPro era você, pelo menu do console. Numa oficina de verdade, quem usa é o balconista numa tela, o mecânico num celular, talvez o sistema de um fornecedor. Esses programas que **usam** o sistema são chamados de **clientes** (não confunda com o cliente da oficina, o dono do carro). Na conversa do dia a dia, a tela que roda no navegador também é chamada de **front-end** ou só **front**, e o programa que guarda as regras e o banco, de **back-end**.

Os clientes não chamam os seus métodos C# diretamente: eles rodam em outras máquinas, às vezes em outras linguagens. O que eles têm em comum é saber falar **HTTP**, o protocolo da web. Uma **Web API** é um programa que fica escutando numa porta, recebe **requisições** HTTP e devolve **respostas** HTTP. É isso que você vai construir hoje.

Uma conversa HTTP tem sempre duas partes:

- **Requisição** (do cliente para a API): um **método** que diz a intenção (`GET` para ler, `POST` para criar...), um **caminho** que diz o quê (`/api/ordens/42`), **cabeçalhos** com informações extras e, às vezes, um **corpo** com os dados (em JSON).
- **Resposta** (da API para o cliente): um **código de status** de três dígitos que resume o resultado, cabeçalhos e, quase sempre, um corpo em JSON.

Os códigos de status são agrupados pela centena: **2xx** deu certo (`200 OK`, `201 Created`, `204 No Content`), **4xx** o cliente pediu algo errado (`400 Bad Request`, `404 Not Found`) e **5xx** o servidor falhou (`500 Internal Server Error`). Saber escolher o código certo é metade do trabalho de uma boa API.

:::frontend Do outro lado do fetch
Você já escreveu centenas de vezes algo assim:

```ts
const resposta = await fetch('/api/ordens/42')
if (resposta.status === 404) mostrarAviso('OS não encontrada')
const os = await resposta.json()
```

Hoje você está **do outro lado** dessa linha: o `fetch` é o cliente; o que você vai escrever é o servidor que responde.
:::

A boa notícia: depois dos dias 9 e 10, a OficinaPro já tem quase tudo o que uma API precisa. Os casos de uso recebem e devolvem DTOs, as regras estão no domínio, o EF está escondido na infraestrutura. A API é só **mais uma camada de apresentação**, no lugar do menu do console. O trabalho de hoje é aprender como o ASP.NET Core recebe uma requisição e a entrega para os seus casos de uso.

As combinações de método e caminho que você vai usar o tempo todo:

| Método | Intenção | Respostas típicas |
|---|---|---|
| `GET /api/ordens` | listar | `200 OK` com a lista |
| `GET /api/ordens/42` | obter um | `200 OK` ou `404 Not Found` |
| `POST /api/ordens` | criar | `201 Created` (com o cabeçalho `Location`) ou `400`/`422` |
| `PUT /api/ordens/42` | substituir | `204 No Content`, `200 OK`, `404` |
| `PATCH /api/ordens/42/status` | alterar uma parte | `200`/`204`, `404`, `409` |
| `DELETE /api/ordens/42` | apagar | `204` ou `404` |

## Criando o projeto

```bash
dotnet new webapi --use-controllers -n Biblioteca.Api
dotnet sln add Biblioteca.Api
dotnet add Biblioteca.Api reference Biblioteca.Application Biblioteca.Infrastructure
```

O `--use-controllers` pede o modelo com **controllers** (classes que agrupam os endpoints), que é o estilo do curso e o mais comum em projetos corporativos. Sem ele, o modelo vem no estilo **Minimal API**, que você vai ver no fim da lição.

O que vem no projeto:

| Arquivo | Para que serve |
|---|---|
| `Program.cs` | monta e liga a aplicação: serviços e pipeline |
| `Controllers/` | as classes com os endpoints |
| `appsettings.json` | configurações (connection string, logs...) |
| `appsettings.Development.json` | configurações que valem só em desenvolvimento |
| `Properties/launchSettings.json` | portas e ambiente ao rodar com `dotnet run` |
| `Biblioteca.Api.http` | requisições de exemplo para testar sem sair do editor |

## O Program.cs, linha por linha

O `Program.cs` de uma API tem sempre o mesmo formato, dividido em duas metades pelo `Build()`:

```csharp Program.cs
var builder = WebApplication.CreateBuilder(args);

// ── 1ª metade: REGISTRAR SERVIÇOS (o contêiner de DI) ──
builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AdicionarInfraestrutura(builder.Configuration);
builder.Services.AdicionarAplicacao();

var app = builder.Build();

// ── 2ª metade: MONTAR O PIPELINE (o caminho de cada requisição) ──
if (app.Environment.IsDevelopment())
    app.MapOpenApi();

app.UseHttpsRedirection();
app.MapControllers();

app.Run();
```

**`WebApplication.CreateBuilder(args)`** prepara tudo o que uma aplicação web precisa antes de existir: lê o `appsettings.json`, as variáveis de ambiente e os argumentos da linha de comando; configura os logs; cria o `builder.Services`, que é o mesmo `ServiceCollection` do dia 9.

**A primeira metade** é exatamente o que você fez no console: registrar no contêiner. `AddControllers` registra o que o ASP.NET precisa para encontrar e executar controllers. Os seus métodos de extensão (`AdicionarInfraestrutura`, `AdicionarAplicacao`) registram contexto, repositórios, unidade de trabalho e casos de uso.

**`builder.Build()`** fecha o contêiner e cria a aplicação. Depois dele, não dá mais para registrar serviços.

**A segunda metade** monta o **pipeline**: a sequência de etapas pela qual cada requisição vai passar. É o assunto da próxima seção, e o mais importante do dia.

**`app.Run()`** liga o servidor (o **Kestrel**, o servidor web embutido no ASP.NET Core) e fica escutando até você apertar Ctrl+C.

## O pipeline de middlewares

Cada `app.UseAlgumaCoisa()` adiciona um **middleware**: uma etapa que recebe a requisição, pode fazer algo com ela, **passa adiante** para a próxima etapa e, quando a resposta volta, pode fazer algo com a resposta também. As etapas formam um corredor de ida e volta:

```text
requisição ─►  HttpsRedirection  ─►  Cronômetro  ─►  Endpoint (controller)
                                                            │
resposta   ◄─  HttpsRedirection  ◄─  Cronômetro  ◄─────────┘
```

Escrever um middleware próprio deixa isso concreto:

```csharp
app.Use(async (contexto, proximo) =>
{
    var inicio = Stopwatch.GetTimestamp();          // na IDA

    await proximo(contexto);                         // passa adiante e ESPERA a volta

    var ms = Stopwatch.GetElapsedTime(inicio).TotalMilliseconds; // na VOLTA
    app.Logger.LogInformation("{Metodo} {Caminho} → {Status} em {Ms:F0} ms",
        contexto.Request.Method, contexto.Request.Path, contexto.Response.StatusCode, ms);
});
```

Tudo antes do `await proximo(contexto)` roda na ida; tudo depois roda na volta, quando o resto do pipeline já produziu a resposta. O `contexto` (um `HttpContext`) carrega a requisição e a resposta.

Duas consequências importantes:

1. **A ordem importa.** Os middlewares rodam na ordem em que foram adicionados. Um middleware de autenticação colocado **depois** do `MapControllers` não protege nada, porque o controller já respondeu.
2. **Um middleware pode encerrar o caminho.** Se ele não chamar `proximo`, a requisição não segue. É isso que o `UseHttpsRedirection` faz com uma requisição em `http://`: responde na hora com um redirecionamento, e nada depois dele chega a ver a requisição. Isso se chama **curto-circuito**.

Rode o "Veja funcionando" desta página: ele mostra duas requisições atravessando esse corredor, uma completa e outra cortada no meio.

:::frontend São os interceptors do axios (dos dois lados)
Um interceptor de request no axios age antes de a chamada sair; um de response age quando a resposta volta. O middleware é as duas coisas num só lugar, separadas pelo `await proximo()`. Se você já usou Express ou o `middleware.ts` do Next.js, o `next()` é o mesmo conceito.
:::

## Configuração: appsettings e ambientes

A connection string não deve ficar no código. No ASP.NET Core, ela vai para o `appsettings.json`:

```json appsettings.json
{
  "ConnectionStrings": {
    "Biblioteca": "Server=.\\SQLEXPRESS;Database=BibliotecaDb;Integrated Security=True;TrustServerCertificate=True"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  }
}
```

:::atencao A barra invertida no JSON
No JSON, `\` é caractere de escape. `.\SQLEXPRESS` precisa ser escrito `.\\SQLEXPRESS`, senão a leitura falha ou o servidor não é encontrado.
:::

E é lida pelo `IConfiguration`:

```csharp
var conexao = builder.Configuration.GetConnectionString("Biblioteca");
```

A configuração vem em **camadas**, e a mais específica vence:

1. `appsettings.json`
2. `appsettings.{Ambiente}.json` (por exemplo `appsettings.Development.json`)
3. **User secrets** (só em desenvolvimento, fora da pasta do projeto)
4. Variáveis de ambiente
5. Argumentos da linha de comando

O **ambiente** vem da variável `ASPNETCORE_ENVIRONMENT`, que o `launchSettings.json` define como `Development` quando você roda localmente. Em produção, ela normalmente é `Production`, e o arquivo de desenvolvimento simplesmente não é lido.

:::frontend É o .env do Vite
`.env`, `.env.development`, `.env.production`, e `import.meta.env.MODE` dizendo qual vale. Mesma ideia: um arquivo base e sobrescritas por ambiente. E o mesmo cuidado: senhas reais não vão para o git. No .NET, o lugar delas em desenvolvimento são os **user secrets** (`dotnet user-secrets set "ConnectionStrings:Biblioteca" "..."`); em produção, variáveis de ambiente ou um cofre de segredos.
:::

### O contexto recebe as opções pelo construtor

Até ontem, o contexto tinha a connection string no `OnConfiguring`. Agora ela vem de fora, e o contexto ganha um construtor que recebe as **opções**:

```csharp BibliotecaContext.cs
public class BibliotecaContext : DbContext
{
    public BibliotecaContext(DbContextOptions<BibliotecaContext> opcoes) : base(opcoes) { }

    public DbSet<Livro> Livros => Set<Livro>();
    // ... sem OnConfiguring
}
```

E quem configura é o registro, na Infraestrutura:

```csharp Biblioteca.Infrastructure/InjecaoDeDependencia.cs
public static IServiceCollection AdicionarInfraestrutura(this IServiceCollection servicos, IConfiguration configuracao)
{
    servicos.AddDbContext<BibliotecaContext>(o =>
        o.UseSqlServer(configuracao.GetConnectionString("Biblioteca")));

    servicos.AddScoped<ILeitorRepositorio, LeitorRepositorio>();
    servicos.AddScoped<IUnidadeDeTrabalho, UnidadeDeTrabalho>();
    // ...
    return servicos;
}
```

Isso tem um efeito na ferramenta de migrations: ela precisa de um projeto de inicialização que saiba montar o contexto com as opções. A API sabe (ela lê o appsettings e registra o contexto), então ela passa a ser o `-s`:

```bash
dotnet ef migrations list -p Biblioteca.Infrastructure -s Biblioteca.Api
```

E o pacote `Microsoft.EntityFrameworkCore.Design` precisa estar no projeto da API.

## Injeção de dependência numa API

Tudo o que você aprendeu no dia 9 continua valendo, com uma diferença que simplifica a vida: **o ASP.NET Core cria um escopo para cada requisição**. Você não chama mais `CreateScope`. Quando a requisição chega, o escopo nasce; o controller e tudo o que ele precisa são criados dentro dele; quando a resposta sai, o escopo é descartado, e com ele o `DbContext`.

Na prática: `Scoped` = "um por requisição". Duas requisições simultâneas têm contextos diferentes (o que resolve o "um contexto, uma operação de cada vez" do dia 7), e os repositórios da mesma requisição compartilham o mesmo contexto (o que faz a unidade de trabalho funcionar).

:::atencao Singleton que depende de Scoped
Se você registrar um serviço como `Singleton` e ele pedir um `DbContext` no construtor, o contexto seria criado uma vez e viveria para sempre, compartilhado por todas as requisições: exatamente o que não pode acontecer. Em desenvolvimento, o ASP.NET detecta isso ao iniciar e lança "Cannot consume scoped service from singleton". Se aparecer, o serviço provavelmente deveria ser `Scoped`.
:::

## Controllers

Um controller é uma classe que agrupa os endpoints de um recurso. Cada método público é uma **action**, ligada a um verbo e a um caminho:

```csharp Controllers/EmprestimosController.cs
[ApiController]
[Route("api/[controller]")]                 // → api/emprestimos
public class EmprestimosController : ControllerBase
{
    private readonly EmprestimoServico _servico;
    private readonly IEmprestimoConsultas _consultas;

    public EmprestimosController(EmprestimoServico servico, IEmprestimoConsultas consultas)
    {
        _servico = servico;
        _consultas = consultas;
    }

    [HttpGet("{id:int}")]                   // GET api/emprestimos/5
    public async Task<ActionResult<EmprestimoDetalhe>> Obter(int id)
    {
        var emprestimo = await _consultas.ObterAsync(id);
        if (emprestimo is null) return NotFound();
        return Ok(emprestimo);
    }

    [HttpGet]                               // GET api/emprestimos?leitorId=3
    public async Task<ActionResult<IReadOnlyList<EmprestimoResumo>>> Listar([FromQuery] int? leitorId)
    {
        return Ok(await _consultas.ListarAsync(leitorId));
    }

    [HttpPost]                              // POST api/emprestimos
    public async Task<ActionResult<EmprestimoCriado>> Criar(EmprestarLivroDados dados)
    {
        var criado = await _servico.EmprestarAsync(dados);
        return CreatedAtAction(nameof(Obter), new { id = criado.EmprestimoId }, criado);
    }
}
```

Vamos por partes.

**Os atributos da classe.** `[ApiController]` liga vários comportamentos de API (o mais visível: validação automática, amanhã). `[Route("api/[controller]")]` define o prefixo; `[controller]` é trocado pelo nome da classe sem o sufixo `Controller`, em minúsculas na prática: `api/emprestimos`.

**`ControllerBase`** é a classe base para APIs (sem suporte a views HTML). Ela fornece os métodos que criam respostas: `Ok()`, `NotFound()`, `BadRequest()`, `NoContent()`, `CreatedAtAction()`, `Conflict()`.

**O construtor** recebe as dependências: é a DI do dia 9 em ação. O ASP.NET cria um controller **novo a cada requisição**, dentro do escopo dela.

**Os atributos das actions** completam a rota. `{id:int}` é um parâmetro de rota com **restrição**: só casa se for um número. `GET api/emprestimos/abc` nem chega na action; vira 404.

**De onde vem cada parâmetro** (o *model binding*): com `[ApiController]`, tipos simples (`int`, `string`) vêm da rota ou da query string, e tipos complexos (um record) vêm do **corpo** da requisição, lido como JSON. Os atributos `[FromRoute]`, `[FromQuery]` e `[FromBody]` tornam isso explícito quando você quiser.

**O retorno** `ActionResult<T>` significa "uma resposta HTTP qualquer, ou um `T` (que vira 200 com JSON)". Por isso a mesma action pode devolver `NotFound()` ou o DTO.

**`CreatedAtAction`** é a resposta certa para um POST que criou algo: status **201**, o objeto criado no corpo e um cabeçalho `Location` com a URL onde ele pode ser obtido (montada a partir da action `Obter` e do id). É o que o curso faz em todos os controllers.

Repare no que **não** está no controller: nenhuma regra, nenhum `Include`, nenhum `SaveChanges`. Ele traduz HTTP em chamada de caso de uso e o resultado em HTTP. É o "menu do console" da API.

:::frontend Cada action é um handler de rota
É como uma rota do Next (`app/api/emprestimos/[id]/route.ts` com `export async function GET`). O caminho vem dos atributos em vez da pasta, e o `params.id` chega como parâmetro do método, já convertido para `int`.
:::

:::dica CancellationToken
Uma action pode receber um `CancellationToken` como parâmetro. O ASP.NET o cancela quando o cliente desiste da requisição (fechou a aba, cancelou a operação, a conexão caiu). Repassando o token para `ToListAsync(token)`, a consulta ao banco também é cancelada, em vez de continuar trabalhando para ninguém.
:::

## JSON: como os seus DTOs viram resposta

O ASP.NET usa o `System.Text.Json` para converter os objetos. Por padrão:

- Propriedades viram **camelCase**: `EmprestimoId` → `"emprestimoId"`. É o padrão mais comum em JSON, e o que os clientes web esperam.
- **Enums viram números**: um status `Concluida` aparece como `4`. Para quem consome a API, isso é ruim: `4` não diz nada sem a tabela do enum na mão. A correção é um conversor:

```csharp
builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
```

Agora sai `"status": "Concluida"`, legível para qualquer cliente, em qualquer linguagem.

- **Ciclos quebram a serialização**: um `Livro` com `Autor` que tem `Livros` que têm `Autor`... É mais um motivo para nunca devolver entidades: com DTOs, o problema não existe.

## Testando a API: OpenAPI, Swagger UI e o arquivo .http

O `AddOpenApi()` + `MapOpenApi()` publica, em `/openapi/v1.json`, uma **descrição** da sua API: todos os endpoints, parâmetros, corpos e respostas, num formato padrão (OpenAPI). Esse documento é lido por ferramentas que geram telas de teste e até o código de clientes prontos (em C#, TypeScript e outras linguagens).

Desde o .NET 9, o modelo não traz mais uma tela pronta. O curso adiciona a do **Swagger UI**:

```bash
dotnet add Biblioteca.Api package Swashbuckle.AspNetCore.SwaggerUI
```

```csharp
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwaggerUI(o => o.SwaggerEndpoint("/openapi/v1.json", "Biblioteca API"));
}
```

Rodando a API e abrindo `/swagger` no navegador, cada endpoint aparece com um botão **Try it out**, que monta e envia a requisição para você.

A outra opção, sem sair do editor, é o arquivo `.http` que veio no modelo (o VS Code lê com a extensão REST Client; o Visual Studio e o Rider leem nativamente):

```http Biblioteca.Api.http
@base = https://localhost:7001

GET {{base}}/api/emprestimos/5

###

POST {{base}}/api/emprestimos
Content-Type: application/json

{ "leitorId": 3, "livroId": 8 }
```

:::dica O certificado de desenvolvimento
Na primeira vez que rodar em `https://localhost`, o navegador pode reclamar do certificado. `dotnet dev-certs https --trust` instala e confia no certificado de desenvolvimento da sua máquina.
:::

## O estilo Minimal API

Além dos controllers, o ASP.NET Core tem um estilo mais enxuto, sem classes: os endpoints são declarados direto no `Program.cs` (ou em métodos de extensão), com lambdas:

```csharp
app.MapGet("/api/emprestimos/{id:int}", async (int id, IEmprestimoConsultas consultas) =>
    await consultas.ObterAsync(id) is { } e ? Results.Ok(e) : Results.NotFound());
```

As dependências chegam como parâmetros da lambda, e o resto (rotas, binding, JSON, pipeline) funciona igual. A própria API deste site de estudos é escrita assim. Para a OficinaPro, vamos de controllers: é o que o curso usa e o que você mais vai encontrar em projetos corporativos existentes.

## Resumo do dia

:::resumo
- A API é **mais uma camada de apresentação**: traduz HTTP em casos de uso e resultados em HTTP.
- `Program.cs`: **serviços** (DI) antes do `Build()`, **pipeline** depois, `Run()` liga o Kestrel.
- **Middlewares**: ida antes do `await proximo()`, volta depois. A ordem importa; um middleware pode **curto-circuitar**.
- **Configuração** em camadas: appsettings, appsettings.{Ambiente}, user secrets, variáveis de ambiente. Atenção ao `\\` no JSON.
- O contexto recebe `DbContextOptions` pelo construtor; a API vira o `-s` das migrations.
- Na API, **Scoped = um por requisição**. Singleton não pode depender de Scoped.
- Controllers: `[ApiController]`, `[Route]`, `[HttpGet("{id:int}")]`, `ActionResult<T>`, `Ok`/`NotFound`/`CreatedAtAction`.
- JSON em camelCase; enums como texto com `JsonStringEnumConverter`.
- OpenAPI + Swagger UI ou arquivo `.http` para testar.
- Amanhã: validação, erros padronizados, paginação e um **cliente** consumindo a API.
:::
