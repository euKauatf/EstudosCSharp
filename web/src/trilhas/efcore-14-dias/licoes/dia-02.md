## Antes do EF Core: o que é um banco relacional

No dia 1 você guardou livros numa `List`, na memória do programa:

```csharp
// a classe Livro do dia 1, com uma propriedade Autor a mais
var livros = new List<Livro>();
livros.Add(new Livro { Id = 1, Titulo = "Dom Casmurro", Preco = 39.90m, Autor = "Machado de Assis" });
livros.Add(new Livro { Id = 2, Titulo = "Iracema", Preco = 29.90m, Autor = "José de Alencar" });
livros.Add(new Livro { Id = 3, Titulo = "Memórias Póstumas", Preco = 54.90m, Autor = "Machado de Assis" });
```

Funciona, mas tem um problema sério: quando o programa fecha, a lista some. Para os dados sobreviverem (e para vários programas e pessoas usarem os mesmos dados), eles precisam ir para um **banco de dados**.

Um **banco de dados relacional** guarda a mesma coisa em **tabelas**. Uma tabela é exatamente essa lista desenhada como planilha:

| Id | Titulo | Preco | Autor |
|---|---|---|---|
| 1 | Dom Casmurro | 39.90 | Machado de Assis |
| 2 | Iracema | 29.90 | José de Alencar |
| 3 | Memórias Póstumas | 54.90 | Machado de Assis |

- Cada **linha** (*row*, ou registro) é um objeto da lista.
- Cada **coluna** é uma propriedade, e tem um **tipo fixo**: a coluna `Preco` só aceita números, a `Titulo` só aceita texto. O banco confere isso a cada gravação: não existe livro com o preço "caro".
- A coluna `Id` é a **chave primária** (*primary key*, PK): um valor que identifica cada linha de forma única e nunca se repete. Pense no número de matrícula de um aluno: dois alunos podem ter o mesmo nome, mas nunca a mesma matrícula. Quem garante isso é o próprio banco.

### Por que "relacional"?

Repare que "Machado de Assis" aparece duas vezes. E se o nome tiver um erro de digitação? Você corrige em um livro e esquece do outro. E se quiser guardar o país do autor? Repetiria em cada livro dele.

O banco relacional resolve isso separando os assuntos em tabelas diferentes e **relacionando** uma com a outra:

**Autores**

| Id | Nome | Pais |
|---|---|---|
| 1 | Machado de Assis | Brasil |
| 2 | José de Alencar | Brasil |

**Livros**

| Id | Titulo | Preco | AutorId |
|---|---|---|---|
| 1 | Dom Casmurro | 39.90 | 1 |
| 2 | Iracema | 29.90 | 2 |
| 3 | Memórias Póstumas | 54.90 | 1 |

A coluna `AutorId` de Livros guarda o `Id` de um autor. Ela se chama **chave estrangeira** (*foreign key*, FK). O banco garante que ela sempre aponte para um autor que existe: se você tentar gravar um livro com `AutorId = 99` e não houver autor 99, o banco recusa. Isso se chama **integridade referencial**, e é uma das coisas que um banco faz por você e que um arquivo JSON jamais faria.

Esse processo de separar os dados para não repetir informação tem nome: **normalização**. Você não precisa decorar as "formas normais"; basta a intuição: **cada fato mora num lugar só**.

:::frontend Você já faz isso com estado
No Redux ou em qualquer store bem organizada, a recomendação é "normalizar o estado": guardar `autoresPorId` e, em cada livro, só o `autorId`, em vez de copiar o autor inteiro dentro de cada livro. É a mesma ideia, com a mesma motivação: um fato, um lugar.
:::

## SQL em 20 minutos

O banco só entende uma linguagem: **SQL**. O EF Core vai escrever SQL para você, mas você precisa conseguir **ler** o que ele escreve. Então, o mínimo:

```sql Criar uma tabela
CREATE TABLE Livros (
    Id      INT IDENTITY(1,1) PRIMARY KEY,  -- o banco numera sozinho: 1, 2, 3...
    Titulo  NVARCHAR(200) NOT NULL,         -- texto de até 200 caracteres, obrigatório
    Preco   DECIMAL(10,2) NOT NULL,         -- até 10 dígitos, 2 depois da vírgula
    AutorId INT NOT NULL,
    CONSTRAINT FK_Livros_Autores FOREIGN KEY (AutorId) REFERENCES Autores(Id)
);
```

```sql Inserir, ler, alterar e apagar
INSERT INTO Livros (Titulo, Preco, AutorId) VALUES (N'Dom Casmurro', 39.90, 1);

SELECT Id, Titulo, Preco FROM Livros WHERE Preco > 30 ORDER BY Titulo;

UPDATE Livros SET Preco = 35.00 WHERE Id = 1;

DELETE FROM Livros WHERE Id = 3;
```

Essas quatro operações têm um apelido que você vai ouvir muito: **CRUD** (*Create, Read, Update, Delete*). Em SQL: `INSERT`, `SELECT`, `UPDATE`, `DELETE`.

E a operação que "junta" tabelas relacionadas:

```sql Juntar livros e autores
SELECT l.Titulo, a.Nome
FROM Livros AS l
INNER JOIN Autores AS a ON a.Id = l.AutorId
WHERE a.Pais = N'Brasil';
```

Leia assim: "pegue cada livro, ache o autor cujo Id é igual ao AutorId do livro, e me mostre o título e o nome". O `l` e o `a` são apelidos para não repetir o nome da tabela.

Alguns detalhes que confundem no começo:

- `NVARCHAR` guarda texto em Unicode (acentos, emojis, qualquer alfabeto). `VARCHAR` guarda só caracteres simples, ocupando metade do espaço. O `N` antes de `'Dom Casmurro'` diz "este texto é Unicode".
- `IDENTITY(1,1)` faz o banco gerar o Id: começa em 1 e soma 1. Se você apagar o livro 3, o próximo será o 4: **números apagados não são reaproveitados**.
- `NOT NULL` é o `required` do banco. `NULL` significa "sem valor", que é o `null` do C#.
- `WHERE` sem cuidado é perigoso: `DELETE FROM Livros` sem `WHERE` apaga **todos** os livros.

## O SQL Server na sua máquina

Você tem o **SQL Server Express** instalado, a versão gratuita do banco da Microsoft. Alguns termos:

- **Servidor** ou **instância**: o programa do SQL Server rodando. Uma máquina pode ter várias instâncias. A sua se chama `SQLEXPRESS`, e o endereço dela é `.\SQLEXPRESS` (o ponto significa "esta máquina").
- **Banco de dados** (*database*): um conjunto de tabelas. Uma instância guarda vários bancos. Cada projeto costuma ter o seu (o nosso vai se chamar `OficinaProDb`).
- **Schema**: uma "pasta" dentro do banco para agrupar tabelas. O padrão é `dbo`. Amanhã vamos usar um schema próprio.
- **Autenticação do Windows** (*Integrated Security*): o SQL Server confia no usuário que está logado no Windows. Não tem senha para você digitar.

Para ver o que existe no banco, use o **SSMS** (SQL Server Management Studio) ou a extensão de SQL Server do VS Code. Conecte no servidor `.\SQLEXPRESS` com autenticação do Windows e expanda "Databases". Hoje, ao fim das tarefas, você vai ver o seu banco aparecer lá.

## O problema que o ORM resolve

Seu código C# pensa em **objetos** (`Livro`, com propriedades). O banco pensa em **tabelas** (linhas e colunas). Alguém precisa traduzir de um para o outro. Sem ajuda, a tradução é assim (isso é ADO.NET, a forma "manual", que o EF Core usa por baixo):

```csharp Sem ORM: ADO.NET na mão
using var conexao = new SqlConnection(stringDeConexao);
conexao.Open();

using var comando = new SqlCommand(
    "SELECT Id, Titulo, Preco FROM Livros WHERE Preco > @preco", conexao);
comando.Parameters.AddWithValue("@preco", 30m);

using var leitor = comando.ExecuteReader();
var livros = new List<Livro>();
while (leitor.Read())
{
    livros.Add(new Livro
    {
        Id = leitor.GetInt32(0),
        Titulo = leitor.GetString(1),
        Preco = leitor.GetDecimal(2)
    });
}
```

Funciona, mas repare em quanta coisa pode dar errado: o SQL é uma string (um erro de digitação só aparece quando roda), a ordem das colunas precisa bater com os `GetInt32(0)`, `GetString(1)`, e você repete esse "copia coluna para propriedade" em todo lugar.

Um **ORM** (*Object-Relational Mapper*) automatiza essa tradução. Com o EF Core, o mesmo código fica:

```csharp Com EF Core
var livros = db.Livros.Where(l => l.Preco > 30).ToList();
```

Você escreve LINQ (que você aprendeu ontem), o EF Core gera o SQL, executa, lê as linhas e cria os objetos `Livro`. Se você errar o nome de uma propriedade, **o código nem compila**.

:::frontend Uma comparação honesta
O EF Core está para o banco assim como o Prisma ou o TypeORM estão para o Node: você descreve o modelo em código, o ORM cria as tabelas e traduz as consultas. Se você já viu `prisma.livro.findMany({ where: { preco: { gt: 30 } } })`, é o mesmo papel, com LINQ no lugar do objeto de filtro.
:::

:::atencao ORM não é desculpa para não saber SQL
O EF Core escreve SQL para você, mas às vezes escreve um SQL ruim, porque você pediu uma coisa ruim sem perceber. Quem sabe ler o SQL gerado pega esses problemas na hora. Por isso, a partir de hoje, **todo exemplo vai mostrar o SQL que o EF gerou**.
:::

## As peças do EF Core

Guarde estes nomes; eles vão aparecer todos os dias:

1. **Entidade**: uma classe C# comum que representa uma tabela (`Livro` vira a tabela `Livros`). É só a classe que você já sabe escrever.
2. **DbContext**: a classe central. Ela representa **uma sessão de conversa com o banco**: sabe qual banco usar, conhece as entidades, acompanha as mudanças nos objetos e grava tudo de uma vez.
3. **DbSet&lt;T&gt;**: uma propriedade do DbContext que representa uma tabela. `DbSet<Livro> Livros` é "a tabela de livros", e é por ele que você consulta e adiciona.
4. **Provider** (provedor): o pacote que sabe falar com um banco específico. Para SQL Server, `Microsoft.EntityFrameworkCore.SqlServer`. Existem providers para PostgreSQL, SQLite, MySQL e outros; o resto do código fica igual.
5. **Modelo**: o "mapa" que o EF Core monta ao iniciar, dizendo qual classe vira qual tabela, qual propriedade vira qual coluna, qual é a chave. Hoje ele vai ser montado só por **convenções** (regras automáticas). Amanhã você aprende a mudar essas regras.

## Instalando os pacotes

O EF Core não vem com o .NET: ele é um pacote do NuGet. No projeto que vai conter o DbContext:

```bash
dotnet add MinhaBiblioteca.Data package Microsoft.EntityFrameworkCore.SqlServer
```

Esse comando baixa a versão mais recente e acrescenta uma linha no `.csproj`:

```xml MinhaBiblioteca.Data.csproj
<ItemGroup>
  <PackageReference Include="Microsoft.EntityFrameworkCore.SqlServer" Version="10.0.0" />
</ItemGroup>
```

O pacote do SQL Server já traz o pacote principal (`Microsoft.EntityFrameworkCore`) como dependência, assim como um pacote npm traz as dele.

:::atencao Se aparecer o aviso NU1902 ou NU1903
Às vezes o NuGet avisa que uma dependência **indireta** (que veio junto, não que você instalou) tem uma vulnerabilidade conhecida, por exemplo em `System.Security.Cryptography.Pkcs`. É o equivalente ao `npm audit`. A correção é instalar você mesmo a versão corrigida desse pacote no projeto, para "vencer" a versão antiga que veio por tabela:

```bash
dotnet add MinhaBiblioteca.Data package System.Security.Cryptography.Pkcs
```

Depois, `dotnet build` de novo e o aviso some.
:::

### Por que um projeto separado para o acesso a dados?

Você poderia colocar tudo no console. Mas lembra da regra de ontem: projetos têm dependências numa direção só. A estrutura que vamos usar (a mesma do curso) é:

```text
MinhaBiblioteca.Domain   ← as entidades. Não depende de ninguém.
MinhaBiblioteca.Data     ← o DbContext. Depende do Domain e do EF Core.
MinhaBiblioteca.Console  ← quem testa. Depende do Data (e, por tabela, do Domain).
```

O Domain não sabe que o EF Core existe. Isso vai ser muito importante no dia 9.

## Escrevendo o DbContext

```csharp BibliotecaContext.cs
using Microsoft.EntityFrameworkCore;
using MinhaBiblioteca.Domain;

namespace MinhaBiblioteca.Data;

public class BibliotecaContext : DbContext
{
    public DbSet<Livro> Livros { get; set; }
    public DbSet<Autor> Autores { get; set; }

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
    {
        optionsBuilder.UseSqlServer(
            @"Server=.\SQLEXPRESS;Database=BibliotecaDb;Integrated Security=True;TrustServerCertificate=True");
    }
}
```

Linha por linha:

- `: DbContext` significa "**herda de** DbContext". A sua classe ganha tudo que o DbContext sabe fazer (salvar, consultar, rastrear) e você só acrescenta o que é seu. Essa ideia se chama **herança**: uma classe aproveita tudo o que outra já tem e acrescenta o que é dela. No C#, ela se escreve com dois pontos depois do nome da classe (`class Filha : Pai`).
- `public DbSet<Livro> Livros { get; set; }` cria a "porta de entrada" para a tabela. Pela convenção, a tabela vai se chamar **Livros**, o nome da propriedade.
- `protected override void OnConfiguring(...)` sobrescreve um método que o DbContext chama quando precisa saber como se conectar. `override` é "estou trocando a implementação que veio do pai". `protected` é "só esta classe e as filhas enxergam".
- `UseSqlServer(...)` diz "use o provider do SQL Server com esta conexão".
- O `@` antes da string a torna **verbatim**: a barra invertida de `.\SQLEXPRESS` vale como barra, e não como início de um caractere especial (como `\n`). Sem o `@`, você teria que escrever `.\\SQLEXPRESS`.

### A connection string, parte por parte

`Server=.\SQLEXPRESS;Database=BibliotecaDb;Integrated Security=True;TrustServerCertificate=True`

| Parte | Significado |
|---|---|
| `Server=.\SQLEXPRESS` | qual servidor: a instância SQLEXPRESS desta máquina (também aparece como `Data Source`) |
| `Database=BibliotecaDb` | qual banco usar (ou criar). Também aparece como `Initial Catalog` |
| `Integrated Security=True` | entrar com o usuário do Windows, sem senha |
| `TrustServerCertificate=True` | aceitar o certificado local, que não é de uma autoridade conhecida. Sem isso, as versões novas recusam a conexão |

:::curso Diferenças em relação aos vídeos
O curso guarda a connection string numa classe `AppConfig` e usa o servidor `Macoratti\sqlexpress`, que é o nome da máquina dele. Na sua, é `.\SQLEXPRESS`. Escrever a string direto no `OnConfiguring` é aceitável só enquanto estamos no console; no dia 11 ela vai para o `appsettings.json`, que é onde ela deve morar.
:::

## Criando o banco: EnsureDeleted e EnsureCreated

O banco `BibliotecaDb` ainda não existe. O EF Core pode criá-lo a partir do modelo:

```csharp Program.cs
using MinhaBiblioteca.Data;

using var db = new BibliotecaContext();

db.Database.EnsureDeleted();  // apaga o banco inteiro, se existir
db.Database.EnsureCreated();  // cria o banco e todas as tabelas a partir do modelo

Console.WriteLine("Banco recriado.");
```

- `EnsureCreated()` olha o seu modelo (as classes e os DbSets) e cria o banco com todas as tabelas, **se o banco ainda não existir**. Se já existir, não faz nada, nem mesmo atualiza uma tabela que mudou.
- `EnsureDeleted()` apaga o banco **com todos os dados**.

Juntos, eles dão um ciclo "sempre do zero" que é ótimo para aprender: mudou uma classe, rodou de novo, o banco reflete a mudança. Para um sistema de verdade isso é inaceitável (ninguém quer perder os dados a cada versão), e por isso no dia 8 vamos trocar esse par por **migrations**.

### O que a palavra using está fazendo ali?

`using var db = new BibliotecaContext();` não é o `using` de importar namespace. É outro uso da mesma palavra: "**quando esta variável sair de escopo, libere os recursos dela**". O DbContext abre conexões com o banco; o `using` garante que elas serão fechadas quando o método terminar, mesmo se acontecer um erro.

:::frontend Pense no cleanup do useEffect
É a mesma preocupação do `return () => subscription.unsubscribe()` no `useEffect`: algo foi aberto e precisa ser fechado. O `using` faz isso automaticamente ao fim do bloco.
:::

E uma regra que vale para sempre: **um DbContext deve viver pouco**. Crie, use para uma tarefa ("cadastrar este livro", "listar os livros caros") e descarte. Não guarde um DbContext numa variável global que vive o programa inteiro. No dia 11 a API vai fazer isso por você: um contexto novo por requisição.

## Gravando: Add e SaveChanges

```csharp Program.cs
var livro = new Livro { Titulo = "Iracema", Preco = 29.90m, Paginas = 208 };
Console.WriteLine(livro.Id);   // 0: ainda não foi para o banco

db.Livros.Add(livro);          // só ANOTA que este livro deve ser inserido
Console.WriteLine(livro.Id);   // ainda 0 (na verdade um valor temporário interno)

db.SaveChanges();              // AGORA envia o INSERT
Console.WriteLine(livro.Id);   // 1: o EF preencheu com o Id que o banco gerou
```

Este é o modelo mental mais importante do EF Core:

1. `Add` **não fala com o banco**. Ele só registra, no DbContext, "este objeto é novo e precisa ser inserido". O nome técnico é: o objeto passa a ser **rastreado** (*tracked*) no estado **Added**.
2. `SaveChanges` olha tudo o que foi anotado, gera os comandos SQL necessários, envia ao banco **numa transação** (tudo ou nada) e, ao terminar, atualiza os objetos (por exemplo, preenchendo o `Id` gerado).

Para gravar vários de uma vez:

```csharp
db.Livros.AddRange(
    new Livro { Titulo = "Senhora", Preco = 32.00m, Paginas = 240 },
    new Livro { Titulo = "Lucíola", Preco = 27.50m, Paginas = 180 });
db.SaveChanges(); // um SaveChanges para os dois
```

O passo a passo visual desse processo está na seção "Veja funcionando" desta página. Vale abrir agora, se ainda não abriu.

## Lendo: ToList, FirstOrDefault e Find

```csharp
// todos os livros
List<Livro> todos = db.Livros.ToList();

// filtrando e ordenando: é o LINQ de ontem, agora em cima de um DbSet
var baratos = db.Livros
    .Where(l => l.Preco < 30)
    .OrderBy(l => l.Titulo)
    .ToList();

// um só, por um critério qualquer
Livro? iracema = db.Livros.FirstOrDefault(l => l.Titulo == "Iracema");
if (iracema is null)
    Console.WriteLine("Não encontrado");

// um só, pela chave primária
Livro? livro1 = db.Livros.Find(1);
```

- `ToList()` executa a consulta e traz as linhas como uma `List<Livro>`.
- `FirstOrDefault(condição)` traz o primeiro que atende ou `null`. No SQL, vira um `SELECT TOP(1) ... WHERE ...`.
- `Find(id)` procura pela chave primária. Ele tem uma particularidade: **primeiro olha nos objetos que o contexto já está rastreando**; só vai ao banco se não achar. Por isso pode ser mais rápido que um `FirstOrDefault(l => l.Id == 1)`.
- `is null` é a forma recomendada de testar nulo em C# (funciona como `=== null`).

## Vendo o SQL que o EF Core gera

Para ver o que vai para o banco, acrescente uma linha no `OnConfiguring`:

```csharp BibliotecaContext.cs
protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
{
    optionsBuilder
        .UseSqlServer(@"Server=.\SQLEXPRESS;Database=BibliotecaDb;Integrated Security=True;TrustServerCertificate=True")
        .LogTo(Console.WriteLine,
               new[] { DbLoggerCategory.Database.Command.Name },
               LogLevel.Information);
}
```

`LogTo` recebe uma função que escreve o log (aqui, `Console.WriteLine`), as categorias de log que interessam (só os comandos enviados ao banco) e o nível mínimo. O `LogLevel` vem do namespace `Microsoft.Extensions.Logging`; se o editor reclamar, acrescente esse `using`.

Rodando o `Add` + `SaveChanges` de antes, aparece algo assim no console:

```sql Log do SaveChanges
Executed DbCommand (12ms) [Parameters=[@p0='?' (DbType = Int32), @p1='?' (Precision = 18) (Scale = 2) (DbType = Decimal), @p2='?' (Size = 4000)], CommandType='Text', CommandTimeout='30']
SET IMPLICIT_TRANSACTIONS OFF;
SET NOCOUNT ON;
INSERT INTO [Livros] ([Paginas], [Preco], [Titulo])
OUTPUT INSERTED.[Id]
VALUES (@p0, @p1, @p2);
```

Vamos ler juntos:

- `Executed DbCommand (12ms)`: o comando foi executado e levou 12 milissegundos.
- `Parameters=[@p0=...]`: os valores não vão "colados" no SQL; vão como **parâmetros**. Isso protege contra **SQL Injection** (o equivalente a não usar `innerHTML` com texto do usuário). O `'?'` esconde os valores por segurança; dá para mostrá-los com `EnableSensitiveDataLogging()`, só em desenvolvimento.
- `INSERT INTO [Livros] (...)`: os colchetes protegem nomes de tabela e coluna (no SQL Server, `[Nome]` permite nomes com espaço ou palavras reservadas).
- `OUTPUT INSERTED.[Id]`: "me devolva o Id que você acabou de gerar". É assim que o EF descobre o valor para preencher no seu objeto.
- Repare no `@p2` com `Size = 4000` e no `@p1` com `Precision = 18, Scale = 2`: são as **convenções** do EF para `string` e `decimal`, que você vai mudar amanhã.

:::dica Ver o SQL sem executar
Para uma consulta (não para um `SaveChanges`), existe um atalho: `db.Livros.Where(l => l.Preco > 30).ToQueryString()` devolve o SQL como texto, sem ir ao banco. Ótimo para estudar.
:::

## As convenções que o EF usou sem você pedir

Abra o banco no SSMS e veja a tabela `Livros` que o `EnsureCreated` criou. Você não escreveu nenhum `CREATE TABLE`, mas o EF Core tomou várias decisões sozinho:

| Decisão | Regra (convenção) |
|---|---|
| Nome da tabela `Livros` | o nome da propriedade `DbSet` no contexto |
| `Id` é a chave primária | propriedade chamada `Id` ou `<NomeDaClasse>Id` |
| `Id` é `IDENTITY(1,1)` | chave inteira é gerada pelo banco |
| `Titulo` é `nvarchar(max) NOT NULL` | `string` sem tamanho vira `nvarchar(max)`; sem `?`, `NOT NULL` |
| `Subtitulo` é `nvarchar(max) NULL` | `string?` aceita nulo |
| `Preco` é `decimal(18,2)` | padrão para `decimal`, **com um aviso no log** |
| schema `dbo` | o padrão do SQL Server |

Repare em como o **`?` do C# virou `NULL` no banco**. A checagem de nulos que você aprendeu ontem não é só uma frescura do compilador: ela decide a estrutura da tabela.

:::atencao O aviso do decimal
Ao montar o modelo, o EF Core registra um aviso parecido com: *"No store type was specified for the decimal property 'Preco'... This will cause values to be silently truncated if they do not fit in the default precision and scale."* Ele está dizendo: "estou usando decimal(18,2) porque você não disse nada; se o valor não couber, vou cortar sem avisar". Amanhã você aprende a dizer exatamente a precisão que quer, e o aviso some.
:::

## Resumo do dia

:::resumo
- Banco relacional: **tabelas** com colunas tipadas; **chave primária** identifica a linha; **chave estrangeira** aponta para a linha de outra tabela, e o banco garante que ela existe.
- SQL básico: `SELECT ... WHERE ... ORDER BY`, `INSERT`, `UPDATE`, `DELETE`, `JOIN`. Você precisa ler, não necessariamente escrever.
- **ORM** traduz objetos ↔ tabelas. O EF Core usa LINQ e gera o SQL.
- **DbContext** é a sessão com o banco; **DbSet&lt;T&gt;** é a tabela; o **provider** fala com o banco específico.
- `EnsureDeleted/EnsureCreated` recriam o banco do zero: bom para estudar, proibido em produção.
- `Add` só anota; `SaveChanges` envia tudo numa transação e preenche o Id gerado.
- `LogTo` mostra o SQL. Leia sempre.
- Amanhã: controlar tipos, tamanhos, obrigatoriedade, valores padrão e nomes com Data Annotations e Fluent API.
:::
