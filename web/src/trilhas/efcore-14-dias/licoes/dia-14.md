## Quando o LINQ não basta

Treze dias de LINQ, e o EF Core traduziu tudo para SQL por você. Na grande maioria do tempo, é assim que deve ser: LINQ é verificado pelo compilador, sobrevive a renomeações e funciona em qualquer banco que o EF suporte.

Mas há situações em que escrever o SQL você mesmo é o caminho certo:

- **Relatórios complexos**, com construções que o LINQ não expressa bem (funções de janela como `ROW_NUMBER() OVER`, `PIVOT`, CTEs recursivas).
- **Recursos específicos do SQL Server**: dicas de consulta, busca de texto completo, a trava `UPDLOCK` de ontem.
- **Objetos que já existem no banco**: views e stored procedures criadas por um DBA, que o sistema precisa usar.
- **Desempenho**: uma consulta que o EF gera de um jeito ruim e que você sabe escrever melhor (raro, mas acontece).

O EF Core não obriga você a escolher entre "tudo em LINQ" e "abandonar o EF". Ele tem formas de executar SQL escrito à mão **e** continuar aproveitando o que ele faz bem: parâmetros seguros, materialização de objetos, rastreamento. É o assunto da primeira parte do dia. A segunda é o fechamento das duas semanas.

## FromSql: SQL que devolve entidades

`FromSql` é chamado num `DbSet` e devolve **entidades** daquele tipo, a partir do seu SQL:

```csharp
var minimo = 50m;
var livros = await db.Livros
    .FromSql($"SELECT * FROM Livros WHERE Preco >= {minimo}")
    .ToListAsync();
```

Parece uma string interpolada comum, mas não é tratada como uma. O `FromSql` recebe um `FormattableString`, e cada `{...}` vira um **parâmetro** de verdade:

```sql Gerado
SELECT * FROM Livros WHERE Preco >= @p0
```

O valor de `minimo` vai separado, como parâmetro. É a mesma proteção contra SQL Injection que o LINQ dá (dia 5).

E o melhor: o resultado é um `IQueryable`. Dá para **continuar em LINQ** depois do SQL:

```csharp
var caros = await db.Livros
    .FromSql($"SELECT * FROM Livros WHERE Preco >= {minimo}")
    .Where(l => l.AutorId == 3)
    .OrderBy(l => l.Titulo)
    .Include(l => l.Autor)
    .ToListAsync();
```

O EF coloca o seu SQL como uma subconsulta e compõe o resto em volta. As entidades voltam **rastreadas**, como em qualquer consulta: dá para alterar e salvar.

Duas exigências, porque o EF vai montar objetos `Livro` a partir do resultado:

- O `SELECT` deve trazer **todas as colunas** que a entidade mapeia, com os **mesmos nomes**. Faltou uma, erro.
- O SQL deve ser algo que possa virar subconsulta (um `SELECT`). Para procedures, veja mais abaixo.

### FromSqlRaw e o perigo da concatenação

Existe também o `FromSqlRaw`, que recebe uma `string` comum, para quando o SQL precisa ser montado dinamicamente (um nome de coluna variável, por exemplo). Os valores devem ir como parâmetros posicionais:

```csharp
db.Livros.FromSqlRaw("SELECT * FROM Livros WHERE Preco >= {0}", minimo); // {0} vira parâmetro: seguro
```

O perigo é este:

```csharp
// NUNCA faça isso
var termo = Request.Query["busca"];
db.Livros.FromSqlRaw($"SELECT * FROM Livros WHERE Titulo LIKE '%{termo}%'");
```

Aqui o `$` monta a string **antes** de chegar ao EF. O `FromSqlRaw` recebe um texto pronto, com o valor do usuário colado dentro. Se o usuário digitar `' ; DELETE FROM Livros; --`, é isso que vai rodar. É o SQL Injection do dia 5, agora possível porque você escolheu o método errado.

:::atencao A regra prática
Use **`FromSql`** (interpolação vira parâmetro) sempre que possível. Use `FromSqlRaw` só quando a **estrutura** do SQL precisar mudar, e mesmo assim com os **valores** em parâmetros (`{0}`, `{1}` ou `SqlParameter`), nunca concatenados. O compilador costuma avisar quando você passa uma string interpolada para um método `Raw`; leia esse aviso como um alarme.
:::

:::curso Nomes antigos
Em materiais e projetos mais antigos, você vai ver `FromSqlInterpolated`. É o nome que o `FromSql` tinha antes do EF Core 7. Funciona igual.
:::

## SqlQuery: SQL que devolve qualquer coisa

`FromSql` só devolve entidades mapeadas. Para relatórios, quase sempre você quer um **DTO** com colunas calculadas, que não corresponde a nenhuma tabela. Para isso existe `Database.SqlQuery<T>`:

```csharp
public record VendasPorAutor(string Autor, int Quantidade, decimal Total);

var relatorio = await db.Database
    .SqlQuery<VendasPorAutor>($"""
        SELECT a.Nome AS Autor, COUNT(*) AS Quantidade, SUM(i.Quantidade * i.ValorUnitario) AS Total
        FROM EncomendaItens i
        JOIN Encomendas e ON e.Id = i.EncomendaId
        JOIN Livros l ON l.Id = i.LivroId
        JOIN Autores a ON a.Id = l.AutorId
        WHERE e.Data >= {inicio}
        GROUP BY a.Nome
        """)
    .ToListAsync();
```

O EF casa cada coluna do resultado com a propriedade de mesmo nome do record. Os aliases (`AS Autor`, `AS Total`) são o que faz esse casamento funcionar. O resultado **não** é rastreado (não são entidades), o que é perfeito para leitura.

O `"""` (três aspas) é a **raw string literal** do C# 11: uma string de várias linhas em que você não precisa escapar aspas nem barras. Com o `$` na frente, as `{...}` continuam virando parâmetros. É a forma mais confortável de escrever SQL longo no C#.

Para um **valor só** (um escalar), o tipo é o próprio valor, e a coluna precisa se chamar `Value`:

```csharp
var total = await db.Database
    .SqlQuery<decimal>($"SELECT SUM(Preco) AS Value FROM Livros")
    .SingleAsync();
```

:::curso O alias Value
O curso mostra esse detalhe (aulas de `SqlQuery`) e ele derruba muita gente: sem `AS Value`, o EF não encontra a coluna. Isso acontece porque, para escalares, o EF monta uma subconsulta e lê a coluna por esse nome.
:::

## ExecuteSql: comandos sem resultado

Para `UPDATE`, `DELETE`, `INSERT` ou qualquer comando que não devolve linhas:

```csharp
var afetadas = await db.Database.ExecuteSqlAsync(
    $"UPDATE Livros SET Preco = Preco * 1.05 WHERE AutorId = {autorId}");
```

Retorna o número de linhas afetadas. Como o `ExecuteUpdate` do dia 7, ele vai direto ao banco, sem `SaveChanges` e sem atualizar entidades rastreadas. Prefira o `ExecuteUpdate`, que é LINQ e é verificado pelo compilador; use `ExecuteSql` quando o comando não couber nele.

## Views

Uma **view** é uma consulta salva no banco com um nome, que pode ser consultada como se fosse uma tabela. É útil para relatórios usados em vários lugares, para esconder a complexidade de JOINs, e para dar a outras ferramentas (um Power BI, por exemplo) uma visão pronta dos dados.

### Criando a view com uma migration

A view é um objeto do banco, então ela entra pelo mesmo caminho de qualquer mudança de esquema: uma migration. O curso tem um roteiro que vale seguir sempre:

1. Escreva e teste o `SELECT` no SSMS até ele estar certo.
2. Crie uma migration **vazia**: `dotnet ef migrations add CriaViewLivrosPopulares ...`
3. Coloque o `CREATE VIEW` no `Up` e o `DROP VIEW` no `Down`.
4. `database update`.

```csharp 20261112_CriaViewLivrosPopulares.cs
protected override void Up(MigrationBuilder migrationBuilder)
{
    migrationBuilder.Sql("""
        CREATE VIEW vw_LivrosPopulares AS
        SELECT l.Id AS LivroId, l.Titulo, a.Nome AS Autor, COUNT(e.Id) AS Emprestimos
        FROM Livros l
        JOIN Autores a ON a.Id = l.AutorId
        LEFT JOIN Emprestimos e ON e.LivroId = l.Id
        GROUP BY l.Id, l.Titulo, a.Nome
        """);
}

protected override void Down(MigrationBuilder migrationBuilder)
{
    migrationBuilder.Sql("DROP VIEW vw_LivrosPopulares");
}
```

### Consultando a view

Dois caminhos. O mais simples é nem mapear: `SqlQuery<LivroPopular>($"SELECT * FROM vw_LivrosPopulares")`.

O outro é mapear a view para um tipo, e aí ela vira consultável em **LINQ**:

```csharp
public class LivroPopular
{
    public int LivroId { get; private set; }
    public string Titulo { get; private set; } = "";
    public string Autor { get; private set; } = "";
    public int Emprestimos { get; private set; }
}
```

```csharp Configuração
modelBuilder.Entity<LivroPopular>()
    .HasNoKey()
    .ToView("vw_LivrosPopulares");
```

```csharp Uso
var top5 = await db.Set<LivroPopular>()
    .Where(p => p.Emprestimos > 0)
    .OrderByDescending(p => p.Emprestimos)
    .Take(5)
    .ToListAsync();
```

- **`HasNoKey()`** declara um tipo **sem chave**. Sem chave, o EF não consegue rastrear nem identificar linhas, então ele é **somente leitura**: nada de `Add`, `Update` ou `Remove`.
- **`ToView`** diz que ele vem de uma view. As migrations **não** tentam criar uma tabela para ele (a view você cria à mão, como acima).
- `db.Set<LivroPopular>()` acessa o tipo sem precisar declarar um `DbSet` no contexto (declarar também funciona).

:::curso Recomendação do curso
O curso recomenda não mapear uma view para uma entidade de domínio. Siga isso: o tipo da view é um **modelo de leitura**, como os DTOs do dia 10. Na Clean Architecture, ele mora na Infraestrutura (ou é projetado para um DTO da Aplicação), nunca no Domínio.
:::

## Stored procedures

Uma **stored procedure** é um programa SQL salvo no banco, com parâmetros, que pode ter lógica (variáveis, `IF`, vários comandos). É comum em empresas com DBAs, em sistemas legados e em operações pesadas que convém rodar inteiras dentro do banco.

Ela também é criada por migration, pelo mesmo roteiro:

```csharp
migrationBuilder.Sql("""
    CREATE PROCEDURE usp_EmprestimosPorPeriodo
        @Inicio DATE,
        @Fim DATE
    AS
    BEGIN
        SET NOCOUNT ON;
        SELECT le.Nome AS Leitor, COUNT(*) AS Quantidade
        FROM Emprestimos e
        JOIN Leitores le ON le.Id = e.LeitorId
        WHERE e.Data >= @Inicio AND e.Data < DATEADD(DAY, 1, @Fim)
        GROUP BY le.Nome
    END
    """);
// Down: DROP PROCEDURE usp_EmprestimosPorPeriodo
```

E chamada com os mesmos três métodos, conforme o que ela devolve:

```csharp
// resultado com formato de DTO
var porLeitor = await db.Database
    .SqlQuery<EmprestimosDoLeitor>($"EXEC usp_EmprestimosPorPeriodo @Inicio = {inicio}, @Fim = {fim}")
    .ToListAsync();

// comando sem resultado
await db.Database.ExecuteSqlAsync($"EXEC usp_ArquivarEmprestimosAntigos {limite}");
```

:::atencao Procedure não compõe
O EF compõe LINQ **em volta** do seu SQL, como subconsulta. Um `EXEC` não pode ser subconsulta. Então, depois de chamar uma procedure, **não** encadeie `Where`, `OrderBy` ou `Include`: execute com `ToListAsync()` direto (e, se precisar, filtre a lista em memória, ou melhor, mude a procedure).

E um caso traiçoeiro: se você usar `FromSql` com `EXEC` num `DbSet` que tem **filtro global** (o soft delete do dia 6), o EF tenta compor o filtro em volta do `EXEC`, e a consulta falha. Use `.IgnoreQueryFilters()` antes do `ToListAsync()` nesse caso.
:::

:::dica Funções do banco e procedures para INSERT/UPDATE
O curso (seção 9) também mostra **funções** do SQL Server mapeadas com `HasDbFunction`, que podem ser usadas dentro do LINQ como se fossem métodos C#, e funções de tabela, que funcionam como "views com parâmetro". E o EF Core 7+ permite mapear o `INSERT`/`UPDATE`/`DELETE` de uma entidade para procedures (`InsertUsingStoredProcedure`), para bancos em que a regra é "toda escrita passa por procedure". Não vamos precisar, mas agora você sabe onde procurar.
:::

## Escolhendo a ferramenta

| Situação | Ferramenta |
|---|---|
| Consulta comum, de qualquer tamanho | LINQ |
| Alteração/exclusão em massa simples | `ExecuteUpdate` / `ExecuteDelete` |
| Consulta que o LINQ não expressa, devolvendo entidades | `FromSql` (+ LINQ depois) |
| Relatório devolvendo DTO ou escalar | `SqlQuery<T>` |
| Comando SQL sem retorno | `ExecuteSql` |
| Consulta reutilizada por vários sistemas | view (via migration) |
| Lógica pesada no banco, ou exigência do DBA | stored procedure (via migration) |

A ordem da tabela também é a ordem de preferência: desça só quando a linha de cima não resolver.

## Duas semanas depois

Pare um instante e olhe para trás. Há catorze dias, `DbContext` era uma palavra, e C# era uma linguagem nova. Agora, a OficinaPro tem:

- um **modelo** com relacionamentos, enums, índices, filtros e seed (dias 2 a 4 e 6)
- **consultas** que trazem só o necessário, sem N+1 (dias 5 e 6)
- **escrita** que você entende por dentro, do ChangeTracker ao `SaveChanges` (dia 7)
- um **banco versionado** por migrations (dia 8)
- **camadas** com regras protegidas no domínio, casos de uso, DTOs e testes (dias 9 e 10)
- uma **API** com erros padronizados, paginação e uma **tela de balcão** consumindo tudo (dias 11 e 12)
- proteção contra **conflitos de concorrência**, numeração própria e colunas calculadas (dia 13)
- e, hoje, **SQL próprio** onde o LINQ não alcança

Isso é, com folga, o que se espera de quem começa num time que trabalha com .NET e EF Core.

## A homologação

A última tarefa de hoje é a **entrega**. Como em todo o projeto, quem decide se está pronto é o cliente. Quando você terminar, peça a homologação a quem faz o papel de cliente para você (um colega, um mentor ou um assistente de IA). Ela funciona assim:

1. O cliente lê o seu código, camada por camada, como revisor técnico.
2. Recrio o banco do zero **só com as migrations** e rodo os testes.
3. Usa a OficinaPro pela tela do balcão, como o balconista usaria: abro uma OS, movimento, provoco erros e conflitos.
4. Confiro cada critério de aceite das tarefas.
5. Devolvo uma lista do que está faltando ou errado, e só então aceito a entrega.

Não se preocupe se a lista vier grande. Faz parte: é exatamente o que acontece num time de verdade, num pull request.

## Para onde ir depois

Algumas trilhas naturais a partir daqui, mais ou menos em ordem de utilidade para o dia a dia:

- **Autenticação e autorização** na API (Identity, tokens JWT, `[Authorize]`), para saber quem é a Ana e quem é o Bruno.
- **Logs estruturados** (Serilog) e observabilidade.
- **Testes de integração** da API com `WebApplicationFactory`, rodando requisições de verdade contra um banco de teste.
- **Docker** e deploy da API e do banco.
- O resto da **seção 10 do curso**: WinForms consumindo a API e o projeto MVC com Razor, para conhecer o caminho de telas renderizadas no servidor.
- **Domain-Driven Design** com mais profundidade: agregados, objetos de valor, eventos de domínio.

## Resumo do dia

:::resumo
- LINQ primeiro. SQL à mão quando o LINQ não expressa, para recursos do banco ou objetos existentes.
- **`FromSql`**: SQL que devolve entidades; interpolação vira parâmetro; aceita LINQ depois. Precisa de todas as colunas.
- **`FromSqlRaw`**: só para SQL dinâmico, com valores em parâmetros. Concatenar valores = SQL Injection.
- **`SqlQuery<T>`**: DTOs e escalares (coluna `Value`), sem rastreamento. Raw string literal (`"""`) para SQL longo.
- **`ExecuteSql`**: comandos; prefira `ExecuteUpdate` quando couber.
- **Views** e **procedures** entram por migration (`Sql` no `Up`, `DROP` no `Down`). View mapeada: `HasNoKey().ToView()`, só leitura.
- Procedure **não compõe**: nada de LINQ depois do `EXEC`, e cuidado com filtros globais.
- E agora: a entrega final da OficinaPro e a homologação.
:::
