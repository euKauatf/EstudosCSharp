## Uma API que funciona × uma API que dá para usar

Ontem a OficinaPro passou a responder por HTTP. Abra o Swagger e tente algumas coisas que um cliente de verdade (a tela do balcão, um app, outro sistema) faria, sem querer:

- mandar um POST com a placa vazia
- pedir a OS 999999
- tentar mudar o status de uma OS entregue
- listar todas as OS de um banco com 50 mil delas
- chamar a API a partir de uma página web servida em outra porta

Algumas dessas respostas vão ser um 500 com uma página de erro, outras um 400 com um formato diferente de cada action, a listagem vai demorar, e a página web vai ser bloqueada pelo navegador. A API **funciona**, mas é difícil de **usar**. Hoje você resolve cada uma dessas coisas, e termina escrevendo um **cliente**: um programa que consome a API do outro lado.

## Validação da entrada

Existem dois tipos de "dado inválido", e é importante separá-los:

| Tipo | Exemplo | Quem confere |
|---|---|---|
| **Formato** | placa vazia, quantidade negativa, e-mail sem @ | a fronteira (o DTO de entrada) |
| **Regra de negócio** | OS entregue não muda de status; limite de 3 livros | o domínio (dia 9) |

A validação de formato não precisa chegar ao caso de uso: se a placa veio vazia, não há o que buscar. Ela é feita com **Data Annotations** nos DTOs, os mesmos atributos do dia 3, agora com outro objetivo:

```csharp Biblioteca.Application/Emprestimos/Dtos.cs
using System.ComponentModel.DataAnnotations;

public record CadastrarLeitorDados(
    [Required(ErrorMessage = "Informe o nome.")]
    [StringLength(100, MinimumLength = 3, ErrorMessage = "O nome deve ter entre 3 e 100 caracteres.")]
    string Nome,

    [Required, EmailAddress(ErrorMessage = "E-mail inválido.")]
    string Email,

    [Range(1900, 2100)]
    int AnoNascimento);
```

Os atributos ficam direto nos parâmetros do record. E aqui entra um dos comportamentos do `[ApiController]` que ficou para hoje: **antes de chamar a action**, o ASP.NET valida o DTO. Se algo falhar, a action **nem é executada**, e a resposta é um 400 com todos os erros, num formato padrão:

```json Resposta 400
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.1",
  "title": "One or more validation errors occurred.",
  "status": 400,
  "errors": {
    "Nome": ["O nome deve ter entre 3 e 100 caracteres."],
    "Email": ["E-mail inválido."]
  },
  "traceId": "00-6a1c..."
}
```

Você não escreveu um `if` sequer. Repare no `errors`: um objeto com o nome do campo e a lista de mensagens dele. É perfeito para a tela mostrar cada erro embaixo do campo certo.

:::dica E o que os atributos não cobrem?
Para validações mais elaboradas (um campo depende do outro, uma lista não pode ter itens repetidos), existe a interface `IValidatableObject`, ou bibliotecas como o **FluentValidation**, muito comum em projetos corporativos. Se encontrar classes `AbstractValidator<T>` no código do trabalho, é ela.
:::

:::atencao Validar na fronteira não substitui o domínio
A API valida o formato, mas o console (e qualquer outra porta futura) não passa por ela. As regras que **sempre** precisam ser verdadeiras continuam no domínio, protegidas pelos métodos da entidade. Uma validação repetida nos dois lugares não é desperdício: a da fronteira dá mensagens melhores e mais cedo; a do domínio garante que nada passa.
:::

## ProblemDetails: um formato de erro para tudo

Aquele JSON do 400 não foi inventado pelo ASP.NET. É um formato padronizado pela internet (a **RFC 9457**, *Problem Details for HTTP APIs*) para descrever erros:

| Campo | Significado |
|---|---|
| `type` | uma URL que identifica o tipo de problema |
| `title` | resumo curto, igual para todas as ocorrências desse tipo |
| `status` | o código HTTP, repetido no corpo |
| `detail` | explicação desta ocorrência específica |
| `instance` | o caminho da requisição que deu problema |

A vantagem de usar o padrão é que o cliente trata **todo** erro da API do mesmo jeito: lê `title` e `detail`, e, se houver, `errors`. Para que a API inteira responda assim (inclusive no 404 e no 500), basta registrar:

```csharp
builder.Services.AddProblemDetails();
```

```csharp
var app = builder.Build();
app.UseExceptionHandler();   // exceções viram ProblemDetails (500)
app.UseStatusCodePages();    // respostas de erro sem corpo (404 vazio) ganham ProblemDetails
```

:::frontend É o formato de erro que você sempre quis que o backend tivesse
Quantas vezes você escreveu `erro.response?.data?.message ?? erro.response?.data?.error ?? 'Erro desconhecido'`? ProblemDetails é o backend combinando um formato só com o front. Do seu lado, um tipo `ProblemDetails` e uma função de tratamento resolvem todas as telas.
:::

## Tratamento global de exceções

Ontem, as actions de escrita tinham um `try/catch` para transformar `RegraDeNegocioException` em 400. Com 20 actions, são 20 cópias do mesmo `catch`. E o que acontece com uma exceção que ninguém pegou? Vira 500, o que está certo, mas com a mensagem técnica, o que não está.

O lugar certo para isso é **um** tratador de exceções global, que fica no início do pipeline e pega tudo o que escapar das actions. No .NET 8 em diante, ele é uma classe que implementa `IExceptionHandler`:

```csharp Biblioteca.Api/TratadorDeExcecoes.cs
public class TratadorDeExcecoes : IExceptionHandler
{
    private readonly IProblemDetailsService _problemas;

    public TratadorDeExcecoes(IProblemDetailsService problemas) => _problemas = problemas;

    public async ValueTask<bool> TryHandleAsync(HttpContext contexto, Exception excecao, CancellationToken ct)
    {
        var (status, titulo) = excecao switch
        {
            NaoEncontradoException => (StatusCodes.Status404NotFound, "Recurso não encontrado"),
            RegraDeNegocioException => (StatusCodes.Status422UnprocessableEntity, "Regra de negócio violada"),
            _ => (0, ""),
        };

        if (status == 0)
            return false; // não é um erro "esperado": deixa o padrão responder 500

        contexto.Response.StatusCode = status;
        return await _problemas.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = contexto,
            Exception = excecao,
            ProblemDetails = new ProblemDetails { Status = status, Title = titulo, Detail = excecao.Message },
        });
    }
}
```

```csharp Program.cs
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<TratadorDeExcecoes>();
// ...
app.UseExceptionHandler(); // o PRIMEIRO do pipeline, para pegar erros de todos os outros
```

Vamos por partes:

- O `switch` com padrões de tipo (`NaoEncontradoException => ...`) é o `switch` de expressão do C#: escolhe pelo **tipo** da exceção. O `_` é o "qualquer outro".
- Para exceções conhecidas, o tratador escolhe o status e escreve um ProblemDetails com a **mensagem da exceção** no `detail`. As mensagens de regra de negócio foram escritas para o usuário ler (dia 9), então podem ir para a tela.
- Para as desconhecidas, ele devolve `false`, e o ASP.NET responde um 500 genérico. Em produção, sem mensagem técnica nem stack trace, que poderiam revelar detalhes internos a um atacante. O erro completo vai para o **log**, que é onde você vai olhar.

Agora as actions ficam limpas, sem nenhum `try/catch`:

```csharp
[HttpPost]
public async Task<ActionResult<EmprestimoCriado>> Criar(EmprestarLivroDados dados)
{
    var criado = await _servico.EmprestarAsync(dados);
    return CreatedAtAction(nameof(Obter), new { id = criado.EmprestimoId }, criado);
}
```

Se o caso de uso lançar `RegraDeNegocioException`, ela sobe pela action, sai do controller, volta pelo pipeline e é pega pelo `UseExceptionHandler` lá no começo do corredor (lembre do "Veja funcionando" de ontem: é a volta).

A `NaoEncontradoException` é uma exceção nova, da Aplicação, lançada pelos casos de uso quando algo pedido não existe ("OS 999 não encontrada"). Separá-la da regra de negócio permite responder 404, que é o significado certo.

### 400 ou 422?

Os dois são "o erro foi seu, cliente", com nuances:

- **400 Bad Request**: a requisição está mal formada ou não passou na validação de formato.
- **422 Unprocessable Content**: a requisição é válida, foi entendida, mas viola uma regra ("essa OS já foi entregue").

Muitas APIs usam 400 para os dois, e não está errado. O importante é escolher e **ser consistente**, para que o cliente saiba o que esperar. No dia 13 vai aparecer um terceiro: o **409 Conflict**, para conflitos de concorrência.

## Paginação, filtros e ordenação pela query string

Uma listagem sem limite é uma bomba-relógio: funciona com 20 OS no banco de desenvolvimento e derruba a tela com 50 mil em produção. Toda listagem de API deve ser **paginada**, e quem pede a página é o cliente, pela query string:

```http
GET /api/emprestimos?leitorId=3&pagina=2&tamanho=20
```

Do lado da API, os parâmetros viram um objeto (com `[FromQuery]`, cada propriedade é lida da query string):

```csharp Biblioteca.Application/Comum/Paginacao.cs
public class FiltroEmprestimos
{
    public int? LeitorId { get; init; }
    public bool? Abertos { get; init; }
    public int Pagina { get; init; } = 1;
    public int Tamanho { get; init; } = 20;
}

public record Pagina<T>(IReadOnlyList<T> Itens, int Total, int NumeroPagina, int Tamanho)
{
    public int TotalPaginas => (int)Math.Ceiling(Total / (double)Tamanho);
}
```

```csharp Na consulta (Infraestrutura)
public async Task<Pagina<EmprestimoResumo>> ListarAsync(FiltroEmprestimos f)
{
    var pagina = Math.Max(1, f.Pagina);
    var tamanho = Math.Clamp(f.Tamanho, 1, 100); // o cliente não decide sozinho quanto carregar

    var consulta = _db.Emprestimos.AsQueryable();
    if (f.LeitorId is not null) consulta = consulta.Where(e => e.LeitorId == f.LeitorId);
    if (f.Abertos is not null) consulta = consulta.Where(e => e.Aberto == f.Abertos);

    var total = await consulta.CountAsync();
    var itens = await consulta
        .OrderByDescending(e => e.Data).ThenBy(e => e.Id)
        .Skip((pagina - 1) * tamanho)
        .Take(tamanho)
        .Select(e => new EmprestimoResumo(e.Id, e.Livro!.Titulo, e.Leitor!.Nome, e.Data, e.Aberto))
        .ToListAsync();

    return new Pagina<EmprestimoResumo>(itens, total, pagina, tamanho);
}
```

```csharp No controller
[HttpGet]
public async Task<ActionResult<Pagina<EmprestimoResumo>>> Listar([FromQuery] FiltroEmprestimos filtro) =>
    Ok(await _consultas.ListarAsync(filtro));
```

Quase tudo aqui é revisão: filtros opcionais montados aos poucos (dia 5), `Skip`/`Take` com `OrderBy` e desempate (dia 5), projeção para DTO (dias 5 e 10). As novidades:

- O **`Math.Clamp`** limita o tamanho da página. Sem ele, `?tamanho=1000000` traria tudo do mesmo jeito.
- O **total** vem de um `CountAsync` sobre a mesma consulta filtrada, antes da paginação. São duas idas ao banco, e é o preço de mostrar "página 2 de 37" na tela.
- O resultado é um **envelope** (`Pagina<T>`) com os itens e os dados da paginação, para a tela montar os controles ("página 2 de 37", botões de anterior e próxima).

:::frontend Do lado do React
`URLSearchParams` monta a query string; o envelope vira `type Pagina<T> = { itens: T[]; total: number; numeroPagina: number; tamanho: number; totalPaginas: number }`. Se você já usou TanStack Query, a chave da consulta é `['emprestimos', filtro]`, e trocar de página é trocar o filtro.
:::

## CORS: quando o navegador bloqueia

Este problema só aparece quando o cliente é uma **página web** rodando no navegador (feita com React, Angular, Vue ou HTML puro com JavaScript). Imagine a página em `http://localhost:5173` e a API em `https://localhost:7001`. A página chama a API e o console do navegador (F12) mostra: "has been blocked by CORS policy". A API até recebeu e respondeu, mas o **navegador** escondeu a resposta do seu código.

Por quê? Por segurança, o navegador só deixa uma página ler respostas de uma **origem** diferente da dela (origem = protocolo + domínio + porta) se o servidor **autorizar** explicitamente. Isso se chama **CORS** (*Cross-Origin Resource Sharing*). É uma proteção do usuário do navegador, não da API: o Swagger, o curl, o arquivo `.http` e um cliente C# com `HttpClient` nem sabem que CORS existe. Se a sua tela não é web, você pode só ler esta seção para saber que o problema existe.

Duas formas de resolver em desenvolvimento.

**1. Autorizar a origem da página na API:**

```csharp
builder.Services.AddCors(o => o.AddPolicy("tela-web", p => p
    .WithOrigins("http://localhost:5173")
    .AllowAnyHeader()
    .AllowAnyMethod()));
// ...
app.UseCors("tela-web"); // antes do MapControllers
```

Liste origens **específicas**. `AllowAnyOrigin()` resolve na hora, mas autoriza qualquer site do mundo a chamar a sua API pelo navegador dos seus usuários.

**2. Não ter origem diferente, com um proxy de desenvolvimento:**

Ferramentas que servem páginas web em desenvolvimento (o **Vite** é a mais comum hoje, usada com React, Vue e outros) sabem repassar chamadas para outro endereço. A configuração no Vite é esta:

```ts vite.config.ts
export default defineConfig({
  server: {
    proxy: { '/api': { target: 'https://localhost:7001', secure: false } },
  },
})
```

A página chama `/api/...` na **própria** origem (5173), e o servidor do Vite repassa para a API. Para o navegador, é tudo uma origem só, então não há CORS. Este site de estudos funciona assim. Em produção, o equivalente é servir a página e a API sob o mesmo domínio.

## Consumindo a API

Uma API só faz sentido com alguém do outro lado. Esse "alguém" é o **cliente**: uma tela web, um app de celular, outro sistema, ou um programa .NET. Para não depender de nenhuma tecnologia de tela, o caminho principal aqui é um cliente em **C#**, o mesmo que o curso usa no projeto WinForms da seção 10: a classe `HttpClient`.

```csharp Balcao/Program.cs
using System.Net.Http.Json;

var http = new HttpClient { BaseAddress = new Uri("https://localhost:7001/") };

var resposta = await http.PostAsJsonAsync("api/emprestimos", new EmprestarLivroDados(3, 8));

if (resposta.IsSuccessStatusCode)
{
    var criado = await resposta.Content.ReadFromJsonAsync<EmprestimoCriado>();
    Console.WriteLine($"Empréstimo {criado!.EmprestimoId}: devolver até {criado.DevolverAte:dd/MM/yyyy}");
}
else
{
    var problema = await resposta.Content.ReadFromJsonAsync<Problema>();
    if (problema?.Errors is { } erros)                  // 400: erros por campo
        foreach (var (campo, mensagens) in erros)
            Console.WriteLine($"{campo}: {string.Join(" ", mensagens)}");
    else                                                 // 404, 422: a mensagem da regra
        Console.WriteLine(problema?.Detail ?? problema?.Title);
}

// os tipos do cliente espelham o JSON da API (não referenciam o projeto da API).
// Num Program.cs com código solto, as declarações de tipo vêm depois do código.
record EmprestarLivroDados(int LeitorId, int LivroId);
record EmprestimoCriado(int EmprestimoId, string Livro, DateOnly DevolverAte);
record Problema(string? Title, string? Detail, int? Status, Dictionary<string, string[]>? Errors);
```

Vamos por partes:

- **`HttpClient`** é quem faz as requisições. `BaseAddress` é o começo de todos os endereços; depois você passa só o caminho.
- **`PostAsJsonAsync`** transforma o objeto em JSON, envia num POST e devolve a resposta. Existem também `GetFromJsonAsync`, `PutAsJsonAsync` e `DeleteAsync`.
- **`ReadFromJsonAsync<T>`** lê o JSON da resposta e monta um objeto do tipo pedido. Ele entende o camelCase da API sozinho (`emprestimoId` → `EmprestimoId`).
- **`IsSuccessStatusCode`** é verdadeiro para os status 2xx. Nos outros casos, o corpo é um ProblemDetails, lido num record do próprio cliente com os campos que interessam.
- Os records do cliente são **cópias** do formato do JSON, e não os DTOs do servidor. Cliente e servidor combinam um contrato (o JSON), não compartilham código. Se o status vier como texto (o `JsonStringEnumConverter` de ontem), use `string` no cliente, ou registre o mesmo conversor nas opções de leitura.

Repare como as peças dos últimos dias se encaixam: a mensagem que aparece para o usuário quando ele tenta um quarto empréstimo foi escrita no **domínio** (dia 9), atravessou o **caso de uso** (dia 10), virou **ProblemDetails** no tratador global (hoje) e chegou à tela do cliente sem nenhuma camada no meio precisar saber dela.

:::dica Datas e dinheiro no JSON
Um `DateOnly` vira `"2026-11-15"` no JSON, e um `DateTime`, `"2026-11-15T14:30:00"`. Um `decimal` vira um número. Seja qual for o cliente, a regra é a mesma: ele **exibe** valores, e quem **calcula** totais é o backend.
:::

:::frontend O mesmo cliente em React/TypeScript
Se a sua tela é web, o equivalente é um cliente pequeno e tipado com `fetch`, que transforma ProblemDetails numa exceção num lugar só:

```ts src/api.ts
export type ProblemDetails = {
  title?: string
  detail?: string
  status?: number
  errors?: Record<string, string[]>
}

export class ErroApi extends Error {
  constructor(public status: number, public problema: ProblemDetails) {
    super(problema.detail ?? problema.title ?? `Erro ${status}`)
  }
}

export async function api<T>(caminho: string, init?: RequestInit): Promise<T> {
  const resposta = await fetch(`/api${caminho}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!resposta.ok) {
    const problema = await resposta.json().catch(() => ({}) as ProblemDetails)
    throw new ErroApi(resposta.status, problema)
  }
  return resposta.status === 204 ? (undefined as T) : resposta.json()
}
```

```ts Uso
// os tipos espelham os DTOs do C# (em camelCase)
type EmprestimoCriado = { emprestimoId: number; livro: string; devolverAte: string }

try {
  const criado = await api<EmprestimoCriado>('/emprestimos', {
    method: 'POST',
    body: JSON.stringify({ leitorId: 3, livroId: 8 }),
  })
  avisar(`Empréstimo ${criado.emprestimoId}: devolver até ${criado.devolverAte}`)
} catch (e) {
  if (e instanceof ErroApi && e.problema.errors) mostrarErrosNosCampos(e.problema.errors) // 400
  else if (e instanceof ErroApi) avisar(e.message) // 404, 422: a mensagem da regra
  else throw e
}
```

Datas chegam como strings (formate com `Intl.DateTimeFormat`) e decimais como `number` (exiba com `Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })`, sem fazer contas de dinheiro no front).
:::

## Resumo do dia

:::resumo
- **Formato** se valida na fronteira (Data Annotations nos DTOs); **regra** se valida no domínio.
- Com `[ApiController]`, DTO inválido nem chega na action: 400 automático com `errors` por campo.
- **ProblemDetails** (RFC 9457): um formato de erro para a API inteira. `AddProblemDetails`, `UseExceptionHandler`, `UseStatusCodePages`.
- **Tratador global** (`IExceptionHandler`): exceções conhecidas viram 404/422 com a mensagem; as desconhecidas, 500 genérico, com o detalhe só no log.
- Actions sem `try/catch`.
- **Paginação** pela query string, com limite máximo, ordenação estável e envelope com o total.
- **CORS** é o navegador protegendo o usuário, e só afeta páginas web. Autorize origens específicas ou use um proxy de desenvolvimento.
- Um **cliente** (`HttpClient` em C#, ou `fetch` numa página web) com tipos que espelham os DTOs e um tratamento de ProblemDetails num lugar só.
- Amanhã: o que acontece quando **duas pessoas** mexem na mesma OS ao mesmo tempo.
:::
