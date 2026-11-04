## O caminho de uma consulta

Quando você escreve:

```csharp
var caros = db.Livros
    .Where(l => l.Preco > 50)
    .OrderBy(l => l.Titulo)
    .ToList();
```

acontece uma sequência que vale a pena conhecer, porque cada problema de desempenho que você vai encontrar mora em um desses passos:

1. **Montagem**: cada método (`Where`, `OrderBy`) acrescenta um pedaço a uma descrição da consulta. Nada vai ao banco.
2. **Tradução**: no `ToList()`, o EF Core pega essa descrição (uma *expression tree*, árvore de expressões) e a traduz para SQL.
3. **Execução**: o SQL vai para o banco, com os valores como parâmetros.
4. **Materialização**: as linhas que voltam viram objetos `Livro`.
5. **Rastreamento**: por padrão, o contexto guarda uma referência a cada objeto, para perceber mudanças depois (o assunto do dia 7).

O passo 2 é o mais mágico. Como o EF consegue "ler" a lambda `l => l.Preco > 50` e transformá-la em `WHERE [l].[Preco] > 50.0`? Porque, quando você chama `Where` num `DbSet`, a lambda não é compilada como uma função comum: ela vira uma **estrutura de dados** que descreve o código ("pegue a propriedade Preco do parâmetro l e compare com 50 usando maior que"). O EF percorre essa estrutura e escreve o SQL equivalente.

:::frontend Uma analogia: o JSX
Quando você escreve `<Botao cor="azul" />`, o React não "executa" o botão: o JSX vira uma descrição (`React.createElement(...)`) que alguém interpreta depois. A expression tree é parecida: o LINQ vira uma descrição que o EF interpreta como SQL. É por isso que nem todo código C# pode ir dentro de um `Where`: se o EF não souber traduzir, ele não tem como mandar para o banco.
:::

## IQueryable × IEnumerable: onde o filtro acontece

Esta é a diferença mais importante do dia, e a causa número um de sistemas lentos feitos com EF Core.

- `IQueryable<T>` é uma consulta **ainda não executada, que roda no banco**. É o que `db.Livros` e `db.Livros.Where(...)` devolvem.
- `IEnumerable<T>` é uma sequência **em memória** (ou que vai ser lida para a memória). Uma `List<T>` é um `IEnumerable<T>`.

O LINQ é o mesmo nos dois, e isso é ótimo e perigoso ao mesmo tempo. Compare:

```csharp
// 1) filtro no BANCO: o SQL tem WHERE, voltam só os livros caros
var a = db.Livros.Where(l => l.Preco > 50).ToList();

// 2) filtro na MEMÓRIA: o SQL é SELECT * FROM Livros, volta a tabela INTEIRA,
//    e só depois o C# filtra
var b = db.Livros.ToList().Where(l => l.Preco > 50).ToList();
```

Os dois devolvem o mesmo resultado. Com 10 livros, ninguém percebe. Com 2 milhões, o segundo traz 2 milhões de linhas pela rede, cria 2 milhões de objetos e joga quase todos fora. A regra:

**Tudo o que reduz os dados (Where, Select, OrderBy, Skip, Take, Count, Any) vem antes do ToList.** O `ToList()` é a fronteira: o que vem antes é SQL, o que vem depois é C# em memória.

### Quando o EF não sabe traduzir

```csharp
static bool EhClassico(Livro l) => l.Titulo.StartsWith("Dom");

var lista = db.Livros.Where(l => EhClassico(l)).ToList(); // InvalidOperationException
```

O EF olha a expression tree, encontra uma chamada para um método seu, que ele não conhece, e lança uma exceção dizendo que *"The LINQ expression ... could not be translated"*. Ele não tem como mandar o seu método para o SQL Server. A mensagem sugere usar `AsEnumerable()` ou `ToList()` antes, para fazer aquela parte em memória. Às vezes é a solução certa; quase sempre, a melhor solução é **reescrever a condição com coisas que o EF traduz** (aqui, `l.Titulo.StartsWith("Dom")` direto no `Where`).

## Quando a consulta executa

Lembra da execução adiada do dia 1? Com o EF ela fica concreta. A consulta vai ao banco quando você:

- materializa: `ToList()`, `ToArray()`, `ToDictionary()`
- pede um elemento: `First()`, `FirstOrDefault()`, `Single()`, `SingleOrDefault()`, `Last()`
- pede um número ou um sim/não: `Count()`, `Any()`, `All()`, `Sum()`, `Max()`, `Min()`, `Average()`
- percorre: `foreach (var l in consulta)`

Isso abre duas armadilhas:

```csharp
var consulta = db.Livros.Where(l => l.Preco > 50);

Console.WriteLine(consulta.Count()); // vai ao banco: SELECT COUNT(*)
foreach (var l in consulta)          // vai ao banco DE NOVO: SELECT ... WHERE
    Console.WriteLine(l.Titulo);
```

Duas idas ao banco. Às vezes é o que você quer (o `Count` é barato), mas se fosse a mesma lista duas vezes, o certo seria materializar uma vez (`var lista = consulta.ToList();`) e reaproveitar.

A segunda armadilha: uma consulta que só executa depois que o contexto foi descartado:

```csharp
IQueryable<Livro> BuscarCaros()
{
    using var db = new BibliotecaContext();
    return db.Livros.Where(l => l.Preco > 50); // devolve a RECEITA, não os dados
}

var caros = BuscarCaros().ToList(); // ObjectDisposedException: o contexto já foi descartado
```

A receita foi devolvida, mas o contexto morreu no fim do método. Quando alguém finalmente executa, não há mais com quem falar. Se o contexto vai morrer, materialize antes.

:::dica ToQueryString: veja o SQL sem executar
`Console.WriteLine(consulta.ToQueryString());` mostra o SQL que seria gerado, sem ir ao banco. Use o tempo todo hoje. É a forma mais rápida de responder "o meu filtro está indo para o banco?".
:::

## Filtrando com Where

Os operadores do C# viram os do SQL:

```csharp
db.Livros.Where(l => l.Preco >= 20 && l.Preco <= 50);  // AND
db.Livros.Where(l => l.Paginas > 500 || l.Preco < 10);  // OR
db.Livros.Where(l => l.Subtitulo == null);               // IS NULL
db.Livros.Where(l => !l.Disponivel);                     // NOT / = 0
db.Livros.Where(l => l.Autor!.Nome == "Machado de Assis"); // JOIN automático!
```

Repare na última: usar a navegação `Autor` **dentro** do `Where` faz o EF gerar o JOIN sozinho. Você não precisa de `Include` para filtrar por um relacionado; o `Include` (dia 6) serve para **trazer** o relacionado junto no resultado. O `!` depois de `Autor` só cala o aviso de nulo: no SQL não existe "navegação nula", existe JOIN.

### Texto

```csharp
db.Livros.Where(l => l.Titulo.Contains("casa"));     // LIKE N'%casa%'
db.Livros.Where(l => l.Titulo.StartsWith("Dom"));    // LIKE N'Dom%'
db.Livros.Where(l => l.Titulo.EndsWith("ema"));      // LIKE N'%ema'
```

E maiúsculas e minúsculas? Aqui o EF **não decide**: quem decide é a configuração do banco (a *collation*). A instalação padrão do SQL Server em português não diferencia maiúsculas de minúsculas, então `Contains("casa")` acha "Casa", "CASA" e "casa". Isso é o contrário do C# em memória, onde `"Casa".Contains("casa")` é `false`. Mais uma diferença entre rodar no banco e rodar na memória.

:::atencao Não use ToLower() para "garantir"
É comum ver `Where(l => l.Titulo.ToLower().Contains(busca.ToLower()))`. No SQL Server com a collation padrão isso não muda o resultado, e ainda impede o banco de usar um índice na coluna, deixando a consulta mais lenta. Confie na collation (ou configure-a), em vez de aplicar funções na coluna.
:::

### Montando filtros opcionais

Numa tela de busca, os filtros são opcionais: o usuário pode preencher só o nome, só o preço, os dois ou nenhum. Como o `IQueryable` é só uma receita, dá para ir acrescentando pedaços:

```csharp
IQueryable<Livro> consulta = db.Livros;

if (!string.IsNullOrWhiteSpace(textoBusca))
    consulta = consulta.Where(l => l.Titulo.Contains(textoBusca));

if (precoMaximo is not null)
    consulta = consulta.Where(l => l.Preco <= precoMaximo);

if (somenteDisponiveis)
    consulta = consulta.Where(l => l.Disponivel);

var resultado = consulta.OrderBy(l => l.Titulo).ToList(); // UM SQL, só com os filtros usados
```

Dois `Where` seguidos viram um `AND` no SQL. Esse padrão vai ser exatamente o que a sua API vai fazer no dia 12, com os filtros vindos da URL.

:::frontend É o mesmo que montar a query string
No frontend você monta `?busca=x&precoMax=50` só com os filtros preenchidos. Aqui é o mesmo raciocínio do outro lado: acrescentar à consulta só o que foi pedido.
:::

## Parâmetros e SQL Injection

Rode o exemplo de cima com `textoBusca = "Dom"` e olhe o log:

```sql Log
Executed DbCommand (3ms) [Parameters=[@__textoBusca_0='?' (Size = 200)], ...]
SELECT [l].[Id], [l].[Titulo], ...
FROM [Livros] AS [l]
WHERE [l].[Titulo] LIKE N'%' + @__textoBusca_0 + N'%'
```

O nome exato do parâmetro muda de versão para versão do EF Core (`@__textoBusca_0`, `@textoBusca`...); o que importa é que **é um parâmetro**. O texto digitado **nunca** é colado dentro do SQL. Se alguém digitar `'; DROP TABLE Livros; --`, o banco procura um título que contenha exatamente esse texto e não acha nada. Com LINQ, você está protegido sem fazer nada. O risco só volta quando você escreve SQL à mão (dia 14), e lá vamos ver como continuar protegido.

## Ordenando

```csharp
db.Livros
    .OrderBy(l => l.Autor!.Nome)       // primeiro por autor
    .ThenByDescending(l => l.Preco)    // empate? o mais caro primeiro
    .ThenBy(l => l.Titulo);            // ainda empatou? por título
```

`OrderBy` / `OrderByDescending` começam a ordenação; `ThenBy` / `ThenByDescending` desempatam.

:::atencao Dois OrderBy seguidos
`.OrderBy(l => l.Autor).OrderBy(l => l.Preco)` **não** ordena por autor e depois por preço: o segundo `OrderBy` recomeça a ordenação do zero, e o primeiro é jogado fora. Para desempatar, é sempre `ThenBy`.
:::

## Projeção com Select: traga só o que precisa

`db.Livros.ToList()` traz **todas** as colunas de cada livro. Se a tela só mostra título e preço, você está trazendo a sinopse de 5000 caracteres à toa. O `Select` escolhe as colunas:

```csharp
var lista = db.Livros
    .Select(l => new { l.Titulo, l.Preco })   // tipo anônimo
    .ToList();
// SQL: SELECT [l].[Titulo], [l].[Preco] FROM [Livros] AS [l]
```

O `new { l.Titulo, l.Preco }` cria um **tipo anônimo**, um objeto sem classe declarada (o compilador inventa um tipo com as propriedades `Titulo` e `Preco` e dá um nome interno a ele). Serve dentro de um método; para devolver o resultado para outra parte do sistema, use um tipo com nome, um **DTO** (*Data Transfer Object*):

```csharp
public record LivroResumo(int Id, string Titulo, string Autor, decimal Preco, bool Caro);

var resumos = db.Livros
    .Select(l => new LivroResumo(
        l.Id,
        l.Titulo,
        l.Autor!.Nome,          // navegação dentro do Select: JOIN automático
        l.Preco,
        l.Preco > 50))          // campo calculado
    .ToList();
```

O SQL gerado traz exatamente cinco valores, com o JOIN para o nome do autor e o `CASE WHEN` para o campo calculado. Repare outra vez: **navegação dentro de `Select` não precisa de `Include`**. O EF entende que você quer o nome do autor e faz o JOIN.

Projeção tem mais uma vantagem: os objetos devolvidos não são entidades, então **não são rastreados** pelo contexto. Mais leve ainda.

:::frontend DTO é o "tipo da resposta"
É o tipo que você escreve no frontend para a resposta da API (`type LivroResumo = { id: number; titulo: string }`), só que do lado de quem monta a resposta. Entidade é como o dado mora no banco; DTO é como ele viaja. No dia 10 os DTOs viram regra.
:::

## Pegando um valor só

```csharp
Livro? l1 = db.Livros.FirstOrDefault(l => l.Isbn == isbn); // SELECT TOP(1)
Livro? l2 = db.Livros.SingleOrDefault(l => l.Isbn == isbn); // SELECT TOP(2), e erro se vierem 2
bool existe = db.Livros.Any(l => l.Isbn == isbn);           // SELECT CASE WHEN EXISTS(...)
int qtd = db.Livros.Count(l => l.Disponivel);               // SELECT COUNT(*)
decimal total = db.Livros.Sum(l => l.Preco);                // SELECT COALESCE(SUM(...), 0.0)
decimal? maisCaro = db.Livros.Max(l => (decimal?)l.Preco);  // SELECT MAX(...)
```

Alguns detalhes:

- `SingleOrDefault` pede **duas** linhas ao banco (`TOP(2)`) para conseguir saber se existe mais de uma. Use quando "mais de uma" for um erro de verdade (um ISBN, que é único). Para "me dá um qualquer", `FirstOrDefault`.
- `Any` é muito mais barato que `Count() > 0`: o banco para no primeiro que encontrar.
- `Max` e `Min` numa tabela vazia lançam exceção se o tipo não aceita nulo, porque não existe "o maior de nada". Converter para `decimal?` dentro do `Max` faz o resultado ser `null` quando não há linhas. O `Sum` não tem esse problema: o EF já usa `COALESCE` para devolver 0.

## Paginação: Skip e Take

Nenhuma tela mostra 10 mil linhas de uma vez. Paginar é pedir "a página 3, com 20 itens por página":

```csharp
int pagina = 3, tamanho = 20;

var paginaDeLivros = db.Livros
    .OrderBy(l => l.Titulo)               // OBRIGATÓRIO: sem ordem, "página 3" não significa nada
    .Skip((pagina - 1) * tamanho)         // pula 40
    .Take(tamanho)                        // pega 20
    .ToList();
```

```sql Gerado
SELECT ... FROM [Livros] AS [l]
ORDER BY [l].[Titulo]
OFFSET @__p_0 ROWS FETCH NEXT @__p_1 ROWS ONLY
```

Por que a ordenação é obrigatória? Porque um banco não garante nenhuma ordem sem `ORDER BY`. Sem ela, o mesmo livro poderia aparecer na página 2 e na 3, ou nunca aparecer. O EF Core inclusive avisa no log quando você usa `Skip`/`Take` sem `OrderBy`.

E, de novo, a fronteira: `Skip/Take` **antes** do `ToList`. Paginar depois do `ToList` é trazer a tabela inteira para mostrar 20 linhas.

### Métodos de extensão: ensinando truques novos ao IQueryable

Como você usaria a mesma lógica de "só os disponíveis, por título" em vários lugares? O C# permite **acrescentar métodos a tipos que você não escreveu**, com métodos de extensão:

```csharp ConsultasDeLivro.cs
public static class ConsultasDeLivro
{
    public static IQueryable<Livro> Disponiveis(this IQueryable<Livro> consulta)
    {
        return consulta.Where(l => l.Disponivel).OrderBy(l => l.Titulo);
    }
}

// uso: parece um método que sempre existiu
var lista = db.Livros.Disponiveis().Take(10).ToList();
```

O segredo é o `this` antes do primeiro parâmetro, numa classe e num método `static`. O compilador transforma `db.Livros.Disponiveis()` em `ConsultasDeLivro.Disponiveis(db.Livros)`. É assim que o próprio LINQ é feito: `Where`, `Select` e todos os outros são métodos de extensão.

E se você quisesse um método que funcionasse para **qualquer** entidade, e não só para `Livro`? Aí entram os **genéricos**: no lugar de `Livro`, um tipo `T` que quem chama decide. Você já usa genéricos (`List<T>`, `DbSet<T>`); escrever um é declarar o `<T>` depois do nome do método e usar `T` no lugar do tipo concreto. Essa é exatamente uma das tarefas de hoje.

## AsNoTracking: consultas só de leitura

Por padrão, toda entidade que uma consulta traz é **rastreada**: o contexto guarda uma cópia dos valores originais para, num futuro `SaveChanges`, descobrir o que mudou. Se você só vai **mostrar** os dados, esse trabalho é desperdício.

```csharp
var lista = db.Livros
    .AsNoTracking()
    .Where(l => l.Preco > 50)
    .ToList();
```

O SQL é o mesmo; a diferença é dentro do seu programa: menos memória e menos processamento. A regra prática:

- **Só leitura** (relatórios, listagens, o GET de uma API): `AsNoTracking()`.
- **Vai alterar e salvar**: deixe rastrear.

Projeções com `Select` para DTO já não são rastreadas, então o `AsNoTracking` nelas não muda nada (mas também não faz mal).

Existe uma variação, `AsNoTrackingWithIdentityResolution()`, para consultas sem rastreamento que trazem relacionados repetidos: ela garante que o mesmo autor, aparecendo em dez livros, seja **um** objeto na memória, e não dez cópias.

:::curso Erro no PDF do curso
Um dos PDFs da seção 4 escreve `_context.AsNoTrackingWithIdentityResolution().Projetos`. Não compila: o método é do `IQueryable`, não do contexto. O certo é `_context.Projetos.AsNoTrackingWithIdentityResolution()`. O arquivo de código TXT que acompanha a aula está correto.
:::

## Resumo do dia

:::resumo
- Uma consulta passa por montagem, tradução para SQL, execução, materialização e rastreamento.
- **IQueryable** roda no banco; **IEnumerable/List** roda na memória. Filtre, projete, ordene e pagine **antes** do `ToList`.
- A consulta executa em `ToList`, `First*`, `Single*`, `Count`, `Any`, `Sum`, `foreach`... Cuidado com executar duas vezes e com contexto descartado.
- `ToQueryString()` mostra o SQL sem executar.
- Navegação dentro de `Where` ou `Select` gera JOIN sozinha.
- Filtros opcionais: vá acrescentando `Where` ao `IQueryable`.
- `OrderBy` + `ThenBy`; nunca dois `OrderBy`.
- `Select` para DTO traz só as colunas necessárias e não rastreia.
- `Skip/Take` sempre com `OrderBy`.
- `AsNoTracking` para leitura.
- Amanhã: trazer relacionados (Include), o problema N+1, agrupamentos e filtros globais.
:::
