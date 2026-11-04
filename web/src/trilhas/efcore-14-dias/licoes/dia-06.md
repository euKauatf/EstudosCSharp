## Os relacionados não vêm sozinhos

Faça este teste num rascunho com o modelo de Autor e Livro de dois dias atrás:

```csharp
var livro = db.Livros.First(l => l.Id == 1);
Console.WriteLine(livro.AutorId);      // 1
Console.WriteLine(livro.Autor is null); // True (!)
```

O livro veio, a FK `AutorId` veio (é uma coluna da tabela `Livros`), mas a navegação `Autor` está nula. O EF Core fez exatamente o que você pediu: um `SELECT` na tabela de livros. Ele **nunca** busca relacionados por conta própria, porque não tem como adivinhar se você precisa deles. Buscar sempre tudo seria desastroso: um livro traz o autor, que traz todos os livros dele, que trazem as categorias, que trazem todos os livros de cada categoria...

Existem três formas de carregar relacionados, e saber escolher entre elas é o assunto da primeira metade do dia:

| Forma | Como | Quando o SQL vai ao banco |
|---|---|---|
| **Eager** (ansiosa) | `Include` na consulta | junto com a consulta principal |
| **Explicit** (explícita) | `Entry(...).Reference/Collection(...).Load()` | quando você manda, depois |
| **Lazy** (preguiçosa) | proxies + navegações `virtual` | sozinho, na hora em que você acessa a navegação |

E existe uma quarta saída, que você já conhece de ontem e que muitas vezes é a melhor: **não carregar entidades, e sim projetar** com `Select`.

## Eager loading: Include e ThenInclude

```csharp
var livros = db.Livros
    .Include(l => l.Autor)
    .ToList();

foreach (var l in livros)
    Console.WriteLine($"{l.Titulo} - {l.Autor!.Nome}"); // Autor preenchido
```

```sql Gerado
SELECT [l].[Id], [l].[AutorId], [l].[Titulo], [a].[Id], [a].[Nome]
FROM [Livros] AS [l]
INNER JOIN [Autores] AS [a] ON [l].[AutorId] = [a].[Id]
```

Um SQL só, com JOIN. O EF lê cada linha, cria o livro, cria (ou reaproveita) o autor e liga os dois. O JOIN é `INNER` porque o relacionamento é obrigatório; num opcional seria `LEFT JOIN`, para não sumir com os livros sem autor.

Para ir mais fundo, `ThenInclude` continua a partir do último incluído:

```csharp
var encomendas = db.Encomendas
    .Include(e => e.Itens)              // encomenda → itens
        .ThenInclude(i => i.Livro)      //   item → livro
            .ThenInclude(l => l.Autor)  //     livro → autor
    .Include(e => e.Distribuidora)      // e, a partir da encomenda, a distribuidora
    .ToList();
```

Leia a indentação como uma árvore: cada `Include` volta para a raiz (a encomenda); cada `ThenInclude` desce um nível a partir do anterior. A indentação é só para você ler; o compilador não se importa.

:::frontend É o include do Prisma
`prisma.encomenda.findMany({ include: { itens: { include: { livro: { include: { autor: true } } } }, distribuidora: true } })`. Mesma árvore, outra sintaxe.
:::

### Filtered include: trazendo só parte da coleção

E se você quer o autor com os livros, mas só os disponíveis, ordenados?

```csharp
var autores = db.Autores
    .Include(a => a.Livros
        .Where(l => l.Disponivel)
        .OrderBy(l => l.Titulo))
    .ToList();
```

Dentro do `Include` de uma **coleção** você pode usar `Where`, `OrderBy`, `ThenBy`, `Skip` e `Take`. Duas restrições que confundem:

1. Só em navegações de **coleção**. Não existe "filtrar" uma referência (um livro tem um autor; ou ele vem, ou não vem).
2. Não aceita `Select`. Para escolher colunas, use projeção, não `Include`.

:::curso Erro na resposta do exercício prático 1 da seção 4
A resposta do curso usa `Include(f => f.FuncionarioDetalhe.Where(...))`. Isso não compila: `FuncionarioDetalhe` é uma navegação de **referência** (1:1), e o filtered include só existe para coleções. Para filtrar funcionários pelo gênero que está no detalhe, filtre na consulta principal: `Where(f => f.FuncionarioDetalhe!.Genero == ...)`, ou projete.
:::

## A explosão cartesiana e o AsSplitQuery

Incluir **duas coleções** na mesma consulta tem um custo escondido. Imagine um autor com 10 livros e 5 prêmios:

```csharp
db.Autores
    .Include(a => a.Livros)
    .Include(a => a.Premios)
    .ToList();
```

O SQL faz dois `LEFT JOIN` a partir do autor. Como livros e prêmios não têm relação entre si, o banco combina **cada livro com cada prêmio**: 10 × 5 = 50 linhas para um autor só, com os dados do autor repetidos 50 vezes e os de cada livro repetidos 5 vezes. Com coleções maiores, isso cresce de forma assustadora. O nome do problema é **explosão cartesiana**, e o EF Core avisa no log quando detecta o risco.

A saída é dividir em várias consultas:

```csharp
db.Autores
    .Include(a => a.Livros)
    .Include(a => a.Premios)
    .AsSplitQuery()
    .ToList();
```

Agora o EF envia **três** SQLs: um para os autores, um para os livros desses autores e um para os prêmios, e junta tudo na memória. Menos dados repetidos, mais idas ao banco. Não existe vencedor universal:

- **Uma consulta** (padrão, *single query*): melhor com uma coleção só, ou coleções pequenas.
- **Split query**: melhor com várias coleções grandes no mesmo `Include`.

Dá para ligar o split como padrão do contexto e desligar caso a caso com `AsSingleQuery()`:

```csharp
optionsBuilder.UseSqlServer(conexao,
    o => o.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery));
```

:::curso Gabarito trocado
O gabarito da questão 10 dos exercícios da seção 4 diz que o comportamento padrão de split é configurado no `OnModelCreating`. Não é: é no `UseSqlServer`, dentro do `OnConfiguring` (ou do `AddDbContext`, quando chegarmos à API), como no exemplo acima.
:::

## Explicit loading: carregar depois, quando precisar

Às vezes você já tem a entidade na mão e, dependendo de alguma condição, precisa dos relacionados:

```csharp
var autor = db.Autores.First(a => a.Id == 1);

if (querVerLivros)
{
    db.Entry(autor).Collection(a => a.Livros).Load();  // SELECT ... WHERE AutorId = 1
}

var livro = db.Livros.First();
db.Entry(livro).Reference(l => l.Autor).Load();        // SELECT ... WHERE Id = @autorId
```

- `db.Entry(objeto)` dá acesso às informações que o contexto tem sobre aquele objeto (você vai usar muito amanhã).
- `.Collection(...)` para coleções, `.Reference(...)` para referências.
- `.Load()` executa o SQL e preenche a navegação.

Dá até para filtrar o que é carregado, ou só contar sem carregar nada:

```csharp
int qtd = db.Entry(autor).Collection(a => a.Livros).Query().Count();
```

## Lazy loading e o problema N+1

O carregamento **preguiçoso** faz a navegação se carregar sozinha no momento em que você a acessa. Parece mágico e cômodo. É desligado por padrão no EF Core, e por um bom motivo. Para ligar, você precisa do pacote `Microsoft.EntityFrameworkCore.Proxies`, chamar `UseLazyLoadingProxies()` na configuração e marcar **todas** as navegações como `virtual`:

```csharp
public class Autor
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public virtual ICollection<Livro> Livros { get; set; } = new List<Livro>();
}
```

Por que `virtual`? Porque o EF cria, em tempo de execução, uma **classe filha** da sua (um *proxy*) que sobrescreve a propriedade: quando você lê `autor.Livros`, o proxy intercepta a leitura e faz a consulta. Só dá para sobrescrever o que é `virtual`.

Agora o problema. Este código parece inocente:

```csharp
var autores = db.Autores.ToList();          // 1 consulta
foreach (var a in autores)
    Console.WriteLine($"{a.Nome}: {a.Livros.Count}"); // 1 consulta POR AUTOR
```

Com 100 autores, são **101 consultas**: uma para a lista e uma para cada autor. É o famoso **problema N+1**: 1 consulta para os pais e N consultas para os filhos. Cada uma é rápida, mas cada ida ao banco tem um custo fixo (rede, abrir comando, esperar). Com o banco em outra máquina, 101 idas podem levar segundos onde uma levaria milissegundos. E o pior: o código não mostra o problema; só o log mostra. Rode o "Veja funcionando" desta página para ver acontecer.

As correções, da mais comum para a mais específica:

```csharp
// 1) Include: uma consulta com JOIN
var autores = db.Autores.Include(a => a.Livros).ToList();

// 2) Projeção: só o que a tela precisa, em uma consulta (o COUNT vira subconsulta)
var resumo = db.Autores
    .Select(a => new { a.Nome, Qtd = a.Livros.Count })
    .ToList();
```

Repare que a projeção nem traz os livros: o banco conta e devolve só o número. Para "nome e quantidade", é imbatível.

:::atencao O N+1 sem lazy loading
O lazy loading é o jeito mais fácil de cair no N+1, mas não o único. Um `Load()` explícito, ou um `db.Livros.Where(l => l.AutorId == a.Id).ToList()` dentro de um `foreach`, produz exatamente o mesmo problema. Regra: **consulta ao banco dentro de laço é suspeita até prova em contrário.**
:::

:::curso Sobre o UseLazyLoadingProxies(false)
A resposta do curso para corrigir o N+1 sugere `UseLazyLoadingProxies(false)`. Não é a forma usual: o lazy loading já vem desligado. Basta não chamar `UseLazyLoadingProxies()`. E lembre que o exercício de lazy loading só funciona com as navegações `virtual`.
:::

## Include ou projeção?

Uma regra simples para decidir:

- **Vai alterar e salvar** a entidade e os relacionados (por exemplo, acrescentar um item a uma encomenda)? Carregue entidades com `Include`, rastreadas.
- **Vai só mostrar** (tela, relatório, resposta de uma API)? Projete com `Select` para um DTO. Traz só as colunas necessárias, não rastreia, não sofre explosão cartesiana e nunca cai no N+1.

Em APIs, a imensa maioria das leituras é projeção. O `Include` aparece principalmente nos fluxos de alteração.

## Agrupando: GroupBy e agregações

Relatórios quase sempre são "por alguma coisa": vendas por mês, livros por autor, faturamento por serviço. É o `GROUP BY` do SQL, e o `GroupBy` do LINQ:

```csharp
var porAutor = db.Livros
    .GroupBy(l => l.Autor!.Nome)
    .Select(g => new
    {
        Autor = g.Key,                // o valor que define o grupo
        Quantidade = g.Count(),
        PrecoMedio = g.Average(l => l.Preco),
        MaisCaro = g.Max(l => l.Preco)
    })
    .OrderByDescending(x => x.Quantidade)
    .ToList();
```

```sql Gerado
SELECT [a].[Nome] AS [Autor], COUNT(*) AS [Quantidade],
       AVG([l].[Preco]) AS [PrecoMedio], MAX([l].[Preco]) AS [MaisCaro]
FROM [Livros] AS [l]
INNER JOIN [Autores] AS [a] ON [l].[AutorId] = [a].[Id]
GROUP BY [a].[Nome]
ORDER BY COUNT(*) DESC
```

Como pensar num grupo: `GroupBy` separa as linhas em "montinhos" com a mesma chave. Cada montinho (`g`) tem a chave (`g.Key`) e as linhas dele, sobre as quais você aplica agregações (`Count`, `Sum`, `Average`, `Min`, `Max`). O `Select` depois do `GroupBy` transforma cada montinho numa linha do resultado.

Para agrupar por mais de uma coisa (por exemplo, ano e mês), a chave é um tipo anônimo:

```csharp
var porMes = db.Encomendas
    .GroupBy(e => new { e.Data.Year, e.Data.Month })
    .Select(g => new
    {
        g.Key.Year,
        g.Key.Month,
        Total = g.Sum(e => e.Itens.Sum(i => i.Quantidade * i.CustoUnitario))
    })
    .OrderBy(x => x.Year).ThenBy(x => x.Month)
    .ToList();
```

:::atencao GroupBy sem agregação
Se você fizer `GroupBy(...).ToList()` e pedir os grupos com todas as linhas dentro, o SQL não tem como devolver "montinhos": um `GROUP BY` só devolve uma linha por grupo. Dependendo da versão, o EF Core ou recusa a consulta, ou traz todas as linhas ordenadas pela chave e agrupa na memória. Em nenhum dos casos é o `GROUP BY` que você queria. Para relatórios, **sempre agregue dentro do `Select`** e confira no log que apareceu `GROUP BY`.
:::

## Índices: deixando as buscas rápidas

Sem índice, para achar o livro com ISBN `978-85-359-0277-1` o banco lê a tabela **inteira**, linha por linha (um *full scan*). Um **índice** é uma estrutura separada, ordenada por aquela coluna, que permite achar o valor quase direto, como o índice remissivo no fim de um livro.

Você já tem alguns de graça: a chave primária é indexada, e o EF cria índice em toda FK. Os outros, você declara:

```csharp
// Fluent API
modelBuilder.Entity<Livro>()
    .HasIndex(l => l.Isbn)
    .IsUnique();                                  // índice único: ISBN não se repete

modelBuilder.Entity<Livro>()
    .HasIndex(l => l.Titulo);                     // só para acelerar buscas

modelBuilder.Entity<Encomenda>()
    .HasIndex(e => new { e.Status, e.Data });     // índice composto

modelBuilder.Entity<Leitor>()
    .HasIndex(l => l.Email)
    .IsUnique()
    .HasFilter("[Email] IS NOT NULL");            // único só entre os que têm e-mail
```

Ou com atributo, **na classe** (não na propriedade):

```csharp
[Index(nameof(Isbn), IsUnique = true)]
[Index(nameof(Titulo))]
public class Livro { /* ... */ }
```

O `nameof(Isbn)` devolve o texto `"Isbn"`, mas verificado pelo compilador: se você renomear a propriedade, ele avisa.

O índice único tem um papel além da velocidade: ele é uma **regra de negócio garantida pelo banco**. Tente gravar dois livros com o mesmo ISBN e vem uma `DbUpdateException`, com a mensagem do SQL Server sobre chave duplicada.

E por que não indexar tudo? Porque cada índice precisa ser atualizado a cada `INSERT`, `UPDATE` e `DELETE`, e ocupa espaço. Indexe as colunas que aparecem em `WHERE`, `ORDER BY` e `JOIN` com frequência, e as que precisam ser únicas.

:::dica Índice composto: a ordem importa
Um índice em `(Status, Data)` ajuda consultas que filtram por `Status`, ou por `Status` e `Data`. Não ajuda muito uma consulta que filtra só por `Data`, porque o índice está ordenado primeiro por status. Pense numa lista telefônica, ordenada por sobrenome e depois por nome: ótima para achar "Silva, Ana", inútil para achar todo mundo chamado "Ana".
:::

## Filtros globais: o soft delete

Muitos sistemas não apagam dados de verdade. Um cliente "excluído" continua no banco, marcado como inativo, porque as vendas antigas dele precisam continuar fazendo sentido. Isso se chama **soft delete** (exclusão lógica).

O problema: agora **toda** consulta precisa lembrar do `Where(c => c.Ativo)`. Uma consulta esquecida mostra clientes excluídos. O EF Core resolve com um filtro aplicado automaticamente:

```csharp
modelBuilder.Entity<Leitor>()
    .HasQueryFilter(l => l.Ativo);
```

A partir daí, `db.Leitores.ToList()` gera `WHERE [l].[Ativo] = CAST(1 AS bit)` sem você escrever nada. Isso vale também para `Include` e para navegações. "Excluir" vira:

```csharp
var leitor = db.Leitores.Find(5);
leitor!.Ativo = false;   // excluir = marcar como INATIVO
db.SaveChanges();
```

E na tela do administrador, que precisa ver todo mundo:

```csharp
var todos = db.Leitores.IgnoreQueryFilters().ToList();
```

:::curso Erro no PDF de Global Query Filter
O texto do PDF diz que excluir é "alterar Ativo para true". É o contrário: **excluir é marcar `Ativo = false`**; o filtro mostra só quem tem `Ativo = true`.
:::

:::atencao Filtro em entidade obrigatória de outra
Se o leitor tem filtro e um empréstimo tem uma navegação **obrigatória** para o leitor, um `Include(e => e.Leitor)` num empréstimo de leitor inativo pode fazer o empréstimo **sumir** do resultado (o JOIN obrigatório não encontra o leitor filtrado). O EF Core avisa disso no log ao montar o modelo. Fique atento ao aviso e decida: aplicar um filtro equivalente no empréstimo, tornar a navegação opcional ou usar `IgnoreQueryFilters` nessas consultas.
:::

Por muito tempo, o EF Core só aceitou **um** filtro por entidade (para ter dois, você combinava com `&&`). O EF Core 10 passou a aceitar filtros **com nome**, vários por entidade, e permite ignorar só um deles. Para o nosso projeto, um filtro só basta.

## Resumo do dia

:::resumo
- Relacionados não vêm sozinhos. Formas de carregar: **eager** (`Include`/`ThenInclude`), **explicit** (`Entry(...).Load()`) e **lazy** (proxies + `virtual`, desligado por padrão).
- **Filtered include** só em coleções, com `Where`/`OrderBy`/`Skip`/`Take`, sem `Select`.
- Várias coleções no mesmo `Include` geram **explosão cartesiana**; `AsSplitQuery` divide em várias consultas.
- **N+1**: consulta dentro de laço. Corrija com `Include` ou, melhor ainda para leitura, com projeção.
- `Include` para alterar; `Select` para mostrar.
- `GroupBy` + agregação dentro do `Select` vira `GROUP BY`. Sem agregação, não.
- **Índices** aceleram buscas e, se únicos, garantem regras. Custam na escrita.
- **Filtro global** (`HasQueryFilter`) para soft delete; `IgnoreQueryFilters` para ver tudo.
- Amanhã: o que acontece quando você **altera** e **apaga** dados. O ChangeTracker por dentro.
:::
