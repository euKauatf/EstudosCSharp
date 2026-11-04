## Por que o banco precisa saber mais do que a classe diz

Ontem o EF Core criou as tabelas sozinho, usando convenções. Funcionou, mas olhe de novo o que ele decidiu:

- Todo texto virou `nvarchar(max)`: uma coluna que aceita até 2 GB de texto. Um título de livro com 2 GB não faz sentido, e colunas `max` têm custos: não podem ser usadas em alguns índices e o banco as trata de forma mais lenta.
- Todo `decimal` virou `decimal(18,2)`, com um aviso no log dizendo "não sei se isso serve, estou chutando".
- Tudo foi para o schema `dbo`, com o nome que a propriedade do `DbSet` tinha.

A classe C# diz **o que** existe (um livro tem título e preço). O banco precisa saber também **como guardar**: quantos caracteres, quantas casas decimais, se aceita acento, qual o valor padrão, em que schema. Hoje você aprende a dizer isso.

Existem três níveis de configuração, e eles têm uma ordem de prioridade:

1. **Convenções**: o que o EF faz se você não disser nada (o que você viu ontem).
2. **Data Annotations**: atributos escritos em cima das propriedades, na própria classe. Vencem as convenções.
3. **Fluent API**: código escrito no `OnModelCreating` do DbContext. **Vence tudo.**

:::frontend Uma analogia com CSS
Pense na especificidade do CSS: o estilo padrão do navegador (convenção) perde para uma classe no elemento (Data Annotation), que perde para uma regra mais específica (Fluent API). Se as duas últimas disserem coisas diferentes sobre a mesma propriedade, vale a Fluent API.
:::

## Data Annotations: configurando em cima da propriedade

Data Annotations são **atributos**: aquelas palavras entre colchetes que ficam em cima de classes e propriedades. Um atributo não executa nada sozinho: ele é uma **etiqueta** (um *metadado*) colada no código. Quem lê a etiqueta é outra parte do sistema, aqui o EF Core, que diz "esta propriedade tem `[MaxLength(200)]`, então a coluna vai ter 200 caracteres".

:::frontend Parecem decorators
No TypeScript, a ideia equivalente são os decorators (`@Component` no Angular, `@Column` no TypeORM).
:::

Veja vários atributos numa entidade só:

```csharp Livro.cs
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace MinhaBiblioteca.Domain;

[Table("Livros", Schema = "acervo")]
public class Livro
{
    [Key]
    public int Id { get; set; }

    [Required]
    [MaxLength(200)]
    public string Titulo { get; set; } = string.Empty;

    [MaxLength(300)]
    public string? Subtitulo { get; set; }

    [MaxLength(17)]
    [Unicode(false)]
    public string Isbn { get; set; } = string.Empty;

    [Precision(10, 2)]
    public decimal Preco { get; set; }

    [Column("QtdPaginas")]
    public int Paginas { get; set; }

    [NotMapped]
    public bool EhLongo => Paginas > 500;
}
```

Atributo por atributo:

| Atributo | O que faz | Resultado no banco |
|---|---|---|
| `[Table("Livros", Schema = "acervo")]` | nome da tabela e schema | tabela `acervo.Livros` |
| `[Key]` | marca a chave primária | `PRIMARY KEY`. Aqui seria desnecessário, porque `Id` já é a convenção; é obrigatório quando a chave tem outro nome, como `Codigo` |
| `[Required]` | não aceita nulo | `NOT NULL` |
| `[MaxLength(200)]` | tamanho máximo | `nvarchar(200)` |
| `[Unicode(false)]` | sem Unicode | `varchar` em vez de `nvarchar` |
| `[Precision(10, 2)]` | dígitos totais e casas decimais | `decimal(10,2)` |
| `[Column("QtdPaginas")]` | nome diferente da coluna | coluna `QtdPaginas` para a propriedade `Paginas` |
| `[NotMapped]` | o EF ignora a propriedade | nenhuma coluna |

Alguns detalhes que merecem calma:

**`[Required]` com Nullable ligado é redundante.** Com `<Nullable>enable</Nullable>`, um `string` sem `?` já vira `NOT NULL`. O `[Required]` não atrapalha e deixa a intenção explícita, mas o que manda de verdade é o `?`. Se houver conflito (`[Required]` num `string?`), a coluna fica `NOT NULL`.

**`decimal(10,2)` quer dizer** 10 dígitos no total, sendo 2 depois da vírgula. Ou seja, até `99.999.999,99`. Para preço de livro ou de peça, sobra. Para o PIB de um país, não.

**`varchar` × `nvarchar`.** O `n` é de *national*: Unicode, 2 bytes por caractere, aceita qualquer alfabeto. Sem o `n`, 1 byte por caractere e só os caracteres básicos. Um ISBN (`978-85-359-0277-1`) ou um código de peça (`FLT-0001`) só tem letras sem acento, números e hífen: `varchar` é suficiente e ocupa metade. Um nome de pessoa precisa de `nvarchar` (pense em "João", "Müller", "Nguyễn").

**`[NotMapped]` e propriedades calculadas.** `EhLongo` é calculada a partir de `Paginas` (o `=>` aqui define uma propriedade só de leitura, calculada a cada acesso). Não faz sentido gravar no banco; o `[NotMapped]` avisa o EF. Na verdade, o EF já ignora propriedades sem `set`, mas deixar explícito evita surpresas.

:::atencao Os using dos atributos
Os atributos moram em namespaces diferentes, e é comum o editor reclamar que não os encontra:
- `[Key]`, `[Required]`, `[MaxLength]`: `System.ComponentModel.DataAnnotations`
- `[Table]`, `[Column]`, `[NotMapped]`, `[DatabaseGenerated]`: `System.ComponentModel.DataAnnotations.Schema`
- `[Precision]`, `[Unicode]`, `[Index]`: `Microsoft.EntityFrameworkCore` (estes exigem que o projeto tenha o pacote do EF Core)

O último item tem uma consequência importante: usar `[Precision]` na entidade obriga o projeto **Domain** a depender do EF Core. Guarde isso para o dia 9.
:::

## Fluent API: configurando no DbContext

A mesma configuração, sem tocar na classe, fica no método `OnModelCreating` do contexto:

```csharp BibliotecaContext.cs
protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    modelBuilder.HasDefaultSchema("acervo");

    modelBuilder.Entity<Livro>(entidade =>
    {
        entidade.ToTable("Livros");
        entidade.HasKey(l => l.Id);

        entidade.Property(l => l.Titulo)
            .IsRequired()
            .HasMaxLength(200);

        entidade.Property(l => l.Subtitulo)
            .HasMaxLength(300);

        entidade.Property(l => l.Isbn)
            .HasMaxLength(17)
            .IsUnicode(false);

        entidade.Property(l => l.Preco)
            .HasPrecision(10, 2);

        entidade.Property(l => l.Paginas)
            .HasColumnName("QtdPaginas");

        entidade.Ignore(l => l.EhLongo);
    });
}
```

Como ler isso:

- `OnModelCreating` é chamado **uma vez**, quando o EF monta o modelo. Ele recebe um `ModelBuilder`, o objeto com que você descreve o modelo.
- `modelBuilder.HasDefaultSchema("acervo")` muda o schema padrão de **todas** as tabelas do contexto.
- `modelBuilder.Entity<Livro>(entidade => { ... })` diz "agora vou configurar a entidade Livro" e te entrega um construtor específico para ela (`entidade`) dentro da lambda.
- `entidade.Property(l => l.Titulo)` aponta para uma propriedade **usando uma lambda**, e não uma string. Se você renomear a propriedade, o compilador avisa aqui. Essa é a grande vantagem sobre strings mágicas.
- Os métodos se **encadeiam** (`.IsRequired().HasMaxLength(200)`): cada um devolve o próprio construtor, para você continuar. Por isso o nome "fluent" (fluente).

:::atencao Erros dos slides do curso nesta parte
Os slides da seção 2 têm três erros que impedem o código de compilar. Se for comparar com eles:
- `HasMaxLength("200")` com aspas: o certo é o número, `HasMaxLength(200)`.
- `ToTabale("Setores")`: o certo é `ToTable`.
- No exemplo do `IsRequired` há um `;` no meio da cadeia, depois do `HasColumnType(...)`. O ponto e vírgula encerra a instrução, e o `.IsRequired()` da linha de baixo fica "solto". Numa cadeia fluente, `;` só no final.
:::

### Tabela de equivalência

| Objetivo | Data Annotation | Fluent API |
|---|---|---|
| Chave primária | `[Key]` | `HasKey(x => x.Codigo)` |
| Obrigatório | `[Required]` | `IsRequired()` |
| Tamanho | `[MaxLength(100)]` | `HasMaxLength(100)` |
| Sem Unicode | `[Unicode(false)]` | `IsUnicode(false)` |
| Tipo exato da coluna | `[Column(TypeName = "varchar(20)")]` | `HasColumnType("varchar(20)")` |
| Nome da coluna | `[Column("Nome_Livro")]` | `HasColumnName("Nome_Livro")` |
| Precisão | `[Precision(10, 2)]` | `HasPrecision(10, 2)` |
| Tabela | `[Table("Livros")]` | `ToTable("Livros")` |
| Schema | `[Table("Livros", Schema = "x")]` | `ToTable("Livros", "x")` ou `HasDefaultSchema("x")` |
| Ignorar | `[NotMapped]` | `Ignore(x => x.Prop)` |
| Valor padrão no banco | não existe | `HasDefaultValue(5)` / `HasDefaultValueSql("GETDATE()")` |
| Chave composta | não existe | `HasKey(x => new { x.A, x.B })` |

Repare nas três últimas linhas: **algumas coisas só a Fluent API faz**. Valor padrão do banco e chave composta são as que mais vão aparecer.

## Qual das duas usar?

As duas funcionam, e o curso mostra as duas. Na prática:

- **Data Annotations** são rápidas de escrever e ficam visíveis ao lado da propriedade. Mas misturam o "como guardar no banco" dentro da classe de negócio, e não cobrem tudo.
- **Fluent API** cobre tudo e deixa a classe de domínio limpa, sem saber que existe banco. Mas fica longe da propriedade, e o `OnModelCreating` cresce muito (no dia 8 você vai organizar isso em uma classe de configuração por entidade).

A recomendação que vamos seguir a partir do dia 9 é **Fluent API**, justamente para o domínio não depender do EF Core. Hoje, de propósito, a tarefa pede uma entidade de cada jeito, para você sentir a diferença.

E uma regra de convivência: **não configure a mesma coisa dos dois jeitos.** Se o `[MaxLength(100)]` diz uma coisa e o `HasMaxLength(150)` diz outra, vale a Fluent API, e quem ler a classe vai ser enganado pelo atributo.

## Valores gerados pelo banco

Algumas colunas recebem valor **do banco**, não do seu código. Os casos mais comuns:

### Identity (a numeração automática)

Você já viu: `int Id` vira `IDENTITY(1,1)`. Se, por algum motivo, você quiser informar o Id você mesmo (por exemplo, um código vindo de outro sistema), desligue a geração:

```csharp
// Data Annotation
[DatabaseGenerated(DatabaseGeneratedOption.None)]
public int Id { get; set; }

// Fluent API
entidade.Property(l => l.Id).ValueGeneratedNever();
```

:::curso Um detalhe dos slides
O slide que mostra uma lista de objetos com `DepartamentoId` preenchido à mão só funciona com a geração desligada (`ValueGeneratedNever`). Com `IDENTITY` ligado, o SQL Server recusa um valor explícito na coluna.
:::

### Valor padrão (DEFAULT)

```csharp
entidade.Property(l => l.DataCadastro)
    .HasDefaultValueSql("GETDATE()");   // o banco preenche com a data e hora dele

entidade.Property(l => l.Exemplares)
    .HasDefaultValue(1);                // o banco usa 1 se ninguém informar
```

- `HasDefaultValueSql` recebe um **trecho de SQL** que o banco executa: `GETDATE()` é a função do SQL Server que devolve a data e hora atual.
- `HasDefaultValue` recebe um **valor C#** fixo.

Por que deixar o banco preencher a data de cadastro, em vez de fazer `DataCadastro = DateTime.Now` no C#? Porque o relógio do banco é **um só**. Se a API rodar em três servidores com relógios ligeiramente diferentes, as datas ficam inconsistentes. E se alguém inserir uma linha direto pelo SSMS, o banco preenche igual.

Com a Data Annotation, o mais próximo que existe é avisar que o banco gera o valor, mas sem dizer qual:

```csharp
[DatabaseGenerated(DatabaseGeneratedOption.Computed)]
public DateTime DataCadastro { get; set; }
```

Isso diz ao EF "não envie esta coluna; leia o que o banco colocar". O `DEFAULT GETDATE()` em si, porém, só a Fluent API cria.

### A armadilha do valor "vazio"

Aqui está um comportamento que surpreende quase todo mundo. Como o EF sabe se você "não informou" um valor? Ele compara com o **valor padrão do tipo C#**: `0` para `int`, `false` para `bool`, `01/01/0001` para `DateTime`. Se a propriedade tem o valor padrão do C#, o EF **não envia** a coluna no INSERT, e o banco aplica o DEFAULT dele.

Na maioria dos casos, é exatamente o que você quer. O problema é quando o valor padrão do C# também é um valor válido:

```csharp
entidade.Property(l => l.Exemplares).HasDefaultValue(1);

var livro = new Livro { Titulo = "Raro", Exemplares = 0 }; // quero ZERO exemplares
db.Livros.Add(livro);
db.SaveChanges();
// no banco: Exemplares = 1 (!)
```

Você pediu 0, mas 0 é o "vazio" de um `int`, então o EF não mandou nada, e o banco colocou 1. O EF Core até registra um aviso sobre isso no log quando monta o modelo. As saídas são: usar um tipo que aceita nulo (`int?`, em que `null` vira o "não informei"), ou configurar o valor "sentinela" com `HasSentinel`, ou simplesmente dar o valor inicial no C# (`= 1`) em vez de no banco.

:::dica Para um bool, prefira o C#
Para "todo livro nasce disponível", o jeito mais simples é `public bool Disponivel { get; set; } = true;` na classe. Se você usar `HasDefaultValue(true)` no banco, nunca vai conseguir gravar `false` num INSERT, porque `false` é o "vazio" do `bool`.
:::

## Seed: o banco nascendo com dados

Muitas vezes o banco precisa nascer com alguns dados: categorias, status, um catálogo inicial. O EF Core faz isso com `HasData`, na Fluent API:

```csharp BibliotecaContext.cs
modelBuilder.Entity<Livro>().HasData(
    new Livro { Id = 1, Titulo = "Dom Casmurro", Isbn = "978-85-359-0277-1", Preco = 39.90m, Paginas = 256 },
    new Livro { Id = 2, Titulo = "Iracema", Isbn = "978-85-7232-014-5", Preco = 29.90m, Paginas = 208 },
    new Livro { Id = 3, Titulo = "Memórias Póstumas", Isbn = "978-85-7232-129-6", Preco = 54.90m, Paginas = 368 }
);
```

Com `EnsureCreated`, essas linhas são inseridas logo depois das tabelas. Duas regras que o EF exige e que parecem estranhas no começo:

1. **O Id tem que ser informado**, mesmo sendo `IDENTITY`. O seed faz parte do modelo, e o EF precisa saber "qual linha é qual" para, no futuro (com migrations), conseguir atualizar ou remover exatamente aquela linha.
2. **Os valores têm que ser fixos.** Nada de `DateTime.Now` ou `Guid.NewGuid()` no seed. Com migrations, o EF compara o modelo atual com o anterior; um valor que muda a cada execução faria ele achar que o seed mudou todas as vezes. Use `new DateTime(2026, 1, 15)`.

:::atencao O próximo Id depois do seed
Se o seed insere os Ids 1, 2 e 3, o próximo livro cadastrado pelo programa vai receber o 4: o SQL Server ajusta o contador do IDENTITY depois do seed. Mas se você tentar inserir pelo programa um livro com `Id = 2`, dá erro de chave duplicada.
:::

## Quem valida o quê

Uma pergunta importante: se a coluna `Titulo` é `NOT NULL` e `nvarchar(200)`, o que acontece quando o programa tenta gravar algo que não cabe?

O EF Core, diferente do antigo Entity Framework 6, **não valida** as Data Annotations antes de salvar. O `[MaxLength(200)]` e o `[Required]` servem para **criar o banco**; na hora do `SaveChanges`, o EF simplesmente monta o comando e envia. Quem recusa é o banco:

```csharp
var livro = new Livro { Titulo = null!, Preco = 10m };
db.Livros.Add(livro);
db.SaveChanges(); // DbUpdateException
```

A exceção que chega ao seu código é uma `DbUpdateException`. Dentro dela (na propriedade `InnerException`) está o erro original do banco, uma `SqlException` com a mensagem do SQL Server, algo como *"Cannot insert the value NULL into column 'Titulo'"*.

Vale fazer o exercício mental (e depois o teste de verdade, na tarefa de hoje): o compilador já tentou te impedir? O EF tentou? Onde exatamente o erro nasceu? E o que muda se, em vez de `null`, o título for uma string vazia `""`? Guarde essa pergunta: ela volta no dia 12, quando você validar os dados **antes** de eles chegarem ao banco.

:::frontend Validação em camadas
É a mesma conversa do frontend: o `required` do input é uma conveniência, mas quem garante de verdade é o backend. Aqui, a última linha de defesa é o banco. Nos próximos dias você vai colocar defesas antes dele: no domínio (dia 9) e na API (dia 12).
:::

## Lendo o CREATE TABLE gerado

Para conferir se a configuração deu certo, não confie só no código: veja o que o banco recebeu. No SSMS, clique com o botão direito na tabela e escolha **Script Table as > CREATE To > New Query Editor Window**. Para o `Livro` configurado acima, você deve ver algo assim:

```sql acervo.Livros
CREATE TABLE [acervo].[Livros](
    [Id] [int] IDENTITY(1,1) NOT NULL,
    [Titulo] [nvarchar](200) NOT NULL,
    [Subtitulo] [nvarchar](300) NULL,
    [Isbn] [varchar](17) NOT NULL,
    [Preco] [decimal](10, 2) NOT NULL,
    [QtdPaginas] [int] NOT NULL,
    CONSTRAINT [PK_Livros] PRIMARY KEY CLUSTERED ([Id] ASC)
)
```

Confira linha a linha com a sua configuração: schema, tamanho, `varchar` × `nvarchar`, `NULL` × `NOT NULL`, precisão, nome da coluna. Esse é exatamente o tipo de conferência que o cliente vai fazer na homologação.

## Resumo do dia

:::resumo
- Três níveis: **convenções** < **Data Annotations** < **Fluent API**. A Fluent API vence.
- Texto: limite o tamanho (`MaxLength`), use `varchar` (`Unicode(false)`) quando não houver acentos, e deixe o `?` decidir `NULL` × `NOT NULL`.
- Dinheiro: `Precision(p, s)` define dígitos totais e casas decimais, e o aviso do log some.
- Schema e nomes: `Table`/`ToTable`, `HasDefaultSchema`, `Column`/`HasColumnName`.
- Valores do banco: `IDENTITY` (padrão), `ValueGeneratedNever`, `HasDefaultValue`, `HasDefaultValueSql("GETDATE()")`. Cuidado com o valor "vazio" do tipo C#.
- `HasData` exige o Id e valores fixos.
- O EF Core **não valida** antes de salvar: o banco recusa, e a exceção chega como `DbUpdateException`.
- Amanhã: tabelas que se relacionam (1:N, 1:1, N:N) e enums.
:::
