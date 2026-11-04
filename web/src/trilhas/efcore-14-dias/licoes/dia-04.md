## Dois jeitos de ligar as coisas

No dia 2 você viu que, no banco, um livro aponta para o autor por uma coluna `AutorId` (a chave estrangeira). No C#, o natural seria outra coisa: o livro ter uma propriedade `Autor` que **é** o objeto autor. O EF Core deixa você ter os dois ao mesmo tempo:

```csharp Livro.cs
public class Livro
{
    public int Id { get; set; }
    public string Titulo { get; set; } = string.Empty;

    public int AutorId { get; set; }      // chave estrangeira: o número
    public Autor? Autor { get; set; }     // navegação: o objeto
}
```

```csharp Autor.cs
public class Autor
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;

    public ICollection<Livro> Livros { get; set; } = new List<Livro>(); // navegação de coleção
}
```

- `AutorId` é a **propriedade de chave estrangeira**. Vira a coluna FK da tabela `Livros`.
- `Autor` é uma **propriedade de navegação de referência**: aponta para **um** objeto.
- `Livros`, no autor, é uma **propriedade de navegação de coleção**: aponta para **vários** objetos.

Navegações não viram colunas. Elas existem só no C#, para você andar de um objeto para outro (`livro.Autor.Nome`, `autor.Livros.Count`). Quem existe no banco é só a FK.

:::frontend Navegação é o "populate"
Se você já usou Mongoose (`.populate('autor')`) ou Prisma (`include: { autor: true }`), a ideia é idêntica: no banco fica o id; no código, você pode pedir o objeto inteiro. E, como lá, o objeto relacionado **não vem sozinho**: você precisa pedir. Isso é o assunto do dia 6.
:::

### Por que `Autor?` com interrogação?

Mesmo que todo livro tenha autor (a FK `AutorId` é `int`, não aceita nulo), a navegação `Autor` pode estar **vazia na memória**: se você buscar um livro sem pedir o autor junto, o EF preenche `AutorId = 1` mas deixa `Autor = null`. O `?` é honesto sobre isso. O curso usa esse mesmo padrão.

E por que `= new List<Livro>()` na coleção? Para ela nunca ser nula. Uma coleção vazia é muito mais fácil de tratar do que uma nula: você pode fazer `foreach` e `Count` sem medo.

## Um para muitos (1:N)

É o relacionamento mais comum: **um** autor tem **muitos** livros; **um** cliente tem **muitos** veículos. Com as classes acima, o EF Core descobre tudo sozinho pelas convenções:

1. Achou uma navegação `Autor` em `Livro` e uma coleção `Livros` em `Autor`: as duas são os lados do mesmo relacionamento.
2. Achou uma propriedade `AutorId` (nome da navegação + `Id`): é a FK.
3. A FK é `int` (não aceita nulo): o relacionamento é **obrigatório**. Todo livro precisa de autor.

O `CREATE TABLE` gerado:

```sql Gerado pelo EF Core
CREATE TABLE [Livros] (
    [Id] int NOT NULL IDENTITY,
    [Titulo] nvarchar(200) NOT NULL,
    [AutorId] int NOT NULL,
    CONSTRAINT [PK_Livros] PRIMARY KEY ([Id]),
    CONSTRAINT [FK_Livros_Autores_AutorId] FOREIGN KEY ([AutorId])
        REFERENCES [Autores] ([Id]) ON DELETE CASCADE
);
CREATE INDEX [IX_Livros_AutorId] ON [Livros] ([AutorId]);
```

Três coisas nasceram sem você pedir: a constraint de FK, um **índice** na coluna `AutorId` (para buscas do tipo "livros deste autor" serem rápidas) e um `ON DELETE CASCADE` (apagar o autor apaga os livros dele; você vai mudar isso já já).

### Gravando com relacionamento

Você pode ligar os objetos de dois jeitos. Pelo número:

```csharp
db.Livros.Add(new Livro { Titulo = "Helena", AutorId = 1 });
db.SaveChanges();
```

Ou pelos objetos, montando um **grafo** (uma árvore de objetos ligados):

```csharp
var autora = new Autor { Nome = "Clarice Lispector" };
autora.Livros.Add(new Livro { Titulo = "A Hora da Estrela" });
autora.Livros.Add(new Livro { Titulo = "Perto do Coração Selvagem" });

db.Autores.Add(autora); // adiciona a autora E os dois livros
db.SaveChanges();
```

No segundo caso, você nunca escreveu `AutorId`. O EF percebe que os livros estão dentro da coleção da autora e faz em ordem: insere a autora, pega o Id gerado, preenche o `AutorId` de cada livro e insere os livros. Tudo num `SaveChanges`, numa transação. Esse "adicionar a árvore inteira" é muito usado: no projeto, uma ordem de serviço vai ser gravada junto com seus itens.

### Obrigatório ou opcional

O que decide se um livro **pode** ficar sem autor é o tipo da FK:

| FK | Relacionamento | Banco |
|---|---|---|
| `int AutorId` | obrigatório | `AutorId int NOT NULL` |
| `int? AutorId` | opcional | `AutorId int NULL` |

No projeto, um veículo sempre tem dono (obrigatório); uma peça pode ou não ter um fornecedor cadastrado (opcional).

## Configurando o 1:N com Fluent API

As convenções resolvem os casos simples. Quando você quer ser explícito (e no dia 9 vamos querer sempre), a Fluent API descreve o relacionamento como uma frase:

```csharp BibliotecaContext.cs
modelBuilder.Entity<Livro>()
    .HasOne(l => l.Autor)            // um livro TEM UM autor
    .WithMany(a => a.Livros)         // que TEM MUITOS livros
    .HasForeignKey(l => l.AutorId)   // ligados pela FK AutorId
    .OnDelete(DeleteBehavior.Restrict); // e não deixe apagar autor que tem livro
```

Leia em voz alta: "a entidade Livro **tem um** Autor, **com muitos** Livros do outro lado, **pela chave estrangeira** AutorId, e **ao apagar**, restrinja". É a mesma informação que as convenções deduziram, mais a regra de exclusão.

Dá para escrever a partir do outro lado, com o mesmo resultado:

```csharp
modelBuilder.Entity<Autor>()
    .HasMany(a => a.Livros)
    .WithOne(l => l.Autor)
    .HasForeignKey(l => l.AutorId);
```

Escolha um lado e configure **uma vez só**.

### Relacionamento de um lado só (unidirecional)

Nem sempre faz sentido navegar nos dois sentidos. Uma editora tem muitos livros, mas talvez você nunca precise de `editora.Livros`. Basta não criar a coleção e chamar `WithMany()` sem nada dentro:

```csharp
modelBuilder.Entity<Livro>()
    .HasOne(l => l.Editora)
    .WithMany()                       // o outro lado não tem navegação
    .HasForeignKey(l => l.EditoraId);
```

## O que acontece ao apagar: OnDelete

Se você apagar um autor que tem livros, o que deve acontecer com os livros? O banco precisa de uma resposta, porque deixar livros apontando para um autor que não existe quebraria a integridade. As opções:

| Comportamento | O que acontece com os filhos | Quando usar |
|---|---|---|
| `Cascade` | são apagados junto | o filho não faz sentido sem o pai (os itens de uma ordem de serviço) |
| `Restrict` | o banco **impede** apagar o pai que tem filhos | o filho tem vida própria (um cliente com histórico não pode sumir) |
| `SetNull` | a FK dos filhos vira `NULL` | relacionamento opcional, o filho sobrevive sem o pai |
| `ClientSetNull` | como o SetNull, mas feito pelo EF só nos objetos carregados na memória | padrão das FKs opcionais |
| `NoAction` | nada é feito pelo EF; o banco decide | evite, salvo casos especiais |

O **padrão** é `Cascade` para relacionamentos obrigatórios e `ClientSetNull` para opcionais. Repare no perigo do padrão: apagar um cliente apagaria, em cascata, todos os veículos dele, e todas as ordens de serviço desses veículos. Um clique e anos de histórico somem. Para dados que importam, decida de propósito.

:::atencao O erro "multiple cascade paths"
O SQL Server recusa criar uma tabela quando existem **dois caminhos de cascata** que chegam nela. Exemplo: Cliente → Veículo → Ordem de Serviço (cascata) e, ao mesmo tempo, Cliente → Ordem de Serviço (cascata). Apagar um cliente faria a OS ser apagada "por dois caminhos", e o SQL Server não aceita. A mensagem é algo como *"Introducing FOREIGN KEY constraint ... may cause cycles or multiple cascade paths"*.

A solução é escolher: pelo menos um dos caminhos vira `Restrict` (ou `NoAction`). É um ótimo motivo para configurar as exclusões conscientemente, e você provavelmente vai encontrar esse erro hoje na OficinaPro.
:::

## Um para um (1:1)

Um leitor da biblioteca tem **uma** carteirinha; uma carteirinha pertence a **um** leitor. O 1:1 é usado para separar dados que nem sempre são necessários (ou que são sensíveis) da tabela principal:

```csharp
public class Leitor
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public Carteirinha? Carteirinha { get; set; }
}

public class Carteirinha
{
    public int Id { get; set; }
    public string Numero { get; set; } = string.Empty;
    public DateOnly Validade { get; set; }

    public int LeitorId { get; set; }           // a FK fica no lado "dependente"
    public Leitor Leitor { get; set; } = null!;
}
```

A pergunta central do 1:1 é: **quem depende de quem?** A carteirinha não existe sem o leitor; o leitor existe sem carteirinha. Então a carteirinha é o **dependente** e é ela que guarda a FK (`LeitorId`). O leitor é o **principal**.

Na Fluent API, quem diz qual é o dependente é o tipo dentro de `HasForeignKey<T>`:

```csharp
modelBuilder.Entity<Leitor>()
    .HasOne(l => l.Carteirinha)
    .WithOne(c => c.Leitor)
    .HasForeignKey<Carteirinha>(c => c.LeitorId)  // <Carteirinha>: ela é a dependente
    .OnDelete(DeleteBehavior.Cascade);
```

No banco, o EF cria um **índice único** em `Carteirinhas.LeitorId`. É isso que transforma um "1:N" em "1:1": a mesma FK não pode se repetir, então cada leitor tem no máximo uma carteirinha.

:::dica O que é aquele null!
`public Leitor Leitor { get; set; } = null!;` é um truque conhecido: diz ao compilador "eu sei que começa nulo, mas o EF vai preencher quando carregar, não me avise". É aceitável **em navegações de entidades do EF**; fora delas, evite. A alternativa honesta é `Leitor?`.
:::

## Muitos para muitos (N:N)

Um livro pode estar em várias categorias (Romance, Clássico, Vestibular); uma categoria tem vários livros. No banco, isso **sempre** precisa de uma terceira tabela, a **tabela de junção**:

| LivroId | CategoriaId |
|---|---|
| 1 | 1 |
| 1 | 2 |
| 2 | 1 |

### N:N por convenção

Se a junção só liga as duas tabelas, sem nenhuma informação extra, o EF Core cria a tabela de junção sozinho. Basta uma coleção de cada lado:

```csharp
public class Livro
{
    // ...
    public ICollection<Categoria> Categorias { get; set; } = new List<Categoria>();
}

public class Categoria
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public ICollection<Livro> Livros { get; set; } = new List<Livro>();
}
```

O EF cria a tabela `CategoriaLivro` com as colunas `CategoriasId` e `LivrosId`, chave primária composta pelas duas, e duas FKs. No C#, você nunca vê essa tabela: simplesmente faz `livro.Categorias.Add(categoria)`. Essas navegações que "pulam" a tabela de junção se chamam **skip navigations**.

Para dar um nome melhor à tabela:

```csharp
modelBuilder.Entity<Livro>()
    .HasMany(l => l.Categorias)
    .WithMany(c => c.Livros)
    .UsingEntity(j => j.ToTable("LivrosCategorias"));
```

### N:N com dados na junção (payload)

Agora um caso diferente: a biblioteca faz **encomendas** de livros a uma distribuidora. Uma encomenda tem vários livros; um livro aparece em várias encomendas. Mas a ligação tem informações **próprias**: quantos exemplares daquele livro, e a que custo, naquela encomenda. Essas informações não pertencem nem ao livro nem à encomenda: pertencem à **ligação**.

Quando a junção tem dados (o *payload*), ela vira uma entidade de verdade:

```csharp
public class Encomenda
{
    public int Id { get; set; }
    public DateTime Data { get; set; }
    public ICollection<EncomendaItem> Itens { get; set; } = new List<EncomendaItem>();
}

public class EncomendaItem
{
    public int EncomendaId { get; set; }
    public Encomenda Encomenda { get; set; } = null!;

    public int LivroId { get; set; }
    public Livro Livro { get; set; } = null!;

    public int Quantidade { get; set; }
    public decimal CustoUnitario { get; set; }
}
```

E a configuração, com a **chave composta** (que só a Fluent API faz):

```csharp
modelBuilder.Entity<EncomendaItem>(item =>
{
    item.ToTable("EncomendaItens");
    item.HasKey(i => new { i.EncomendaId, i.LivroId }); // a PK são as duas FKs juntas

    item.Property(i => i.CustoUnitario).HasPrecision(10, 2);

    item.HasOne(i => i.Encomenda)
        .WithMany(e => e.Itens)
        .HasForeignKey(i => i.EncomendaId)
        .OnDelete(DeleteBehavior.Cascade);   // apagou a encomenda, os itens vão junto

    item.HasOne(i => i.Livro)
        .WithMany()
        .HasForeignKey(i => i.LivroId)
        .OnDelete(DeleteBehavior.Restrict);  // não dá para apagar um livro que já foi encomendado
});
```

O `new { i.EncomendaId, i.LivroId }` é um **tipo anônimo**: um objeto criado na hora, sem classe. Aqui ele serve só para dizer "a chave é este par de propriedades". A consequência da chave composta: o mesmo livro não pode aparecer duas vezes na mesma encomenda (se quiser mais exemplares, aumente a quantidade).

:::frontend Por que guardar o custo na junção, se o livro já tem preço?
Pelo mesmo motivo que um carrinho de compras guarda o preço no momento da compra: o preço do livro muda, mas a encomenda feita em março precisa continuar mostrando o valor de março. Na OficinaPro, o item da ordem de serviço vai guardar o valor do serviço **no dia da OS**.
:::

## Enums: opções fechadas que viram coluna

O status de uma encomenda tem um conjunto fechado de valores. Um `enum` representa isso:

```csharp
public enum StatusEncomenda
{
    Rascunho = 1,
    Enviada = 2,
    Recebida = 3,
    Cancelada = 9
}

public class Encomenda
{
    // ...
    public StatusEncomenda Status { get; set; } = StatusEncomenda.Rascunho;
}
```

Por padrão, o EF Core grava o enum como **número** (`int`). O banco fica com `Status = 2`, e só o C# sabe que 2 é "Enviada". Isso tem dois riscos:

1. Quem olha o banco direto (um relatório, um DBA, você no SSMS) vê números sem significado.
2. Se alguém reordenar o enum sem valores explícitos, os números mudam e os dados antigos passam a significar outra coisa. Por isso, **dê números explícitos** aos membros do enum, como no exemplo.

A alternativa é gravar o **nome**:

```csharp
modelBuilder.Entity<Encomenda>()
    .Property(e => e.Status)
    .HasConversion<string>()
    .HasMaxLength(20);
```

Agora a coluna é `nvarchar(20)` e guarda `"Enviada"`. Ocupa um pouco mais de espaço e quebra se alguém **renomear** um membro do enum, mas o banco fica legível. Não existe resposta certa universal; o importante é decidir de propósito. Na OficinaPro, o cliente quer ler o status no SSMS.

:::curso Enums no curso
O curso grava enums como `int` (com valores explícitos como `Concluido = 100`, `Cancelado = -1`) e não mostra o `HasConversion`. As duas formas são válidas.
:::

## Seed com relacionamentos

O `HasData` de ontem funciona com relacionamentos, com uma regra: **use as FKs, não as navegações.** O seed não aceita objetos aninhados.

```csharp
modelBuilder.Entity<Autor>().HasData(
    new Autor { Id = 1, Nome = "Machado de Assis" },
    new Autor { Id = 2, Nome = "José de Alencar" });

modelBuilder.Entity<Livro>().HasData(
    new Livro { Id = 1, Titulo = "Dom Casmurro", AutorId = 1 },
    new Livro { Id = 2, Titulo = "Iracema", AutorId = 2 });

modelBuilder.Entity<EncomendaItem>().HasData(
    new EncomendaItem { EncomendaId = 1, LivroId = 1, Quantidade = 5, CustoUnitario = 22.00m });
```

Para o N:N por convenção (que não tem classe de junção), o seed é feito pelo `UsingEntity`, com objetos anônimos cujas propriedades têm o nome das colunas da junção:

```csharp
modelBuilder.Entity<Livro>()
    .HasMany(l => l.Categorias)
    .WithMany(c => c.Livros)
    .UsingEntity(j => j.HasData(
        new { LivrosId = 1, CategoriasId = 1 },
        new { LivrosId = 1, CategoriasId = 2 }));
```

Os Ids precisam ser coerentes: se um item aponta para a encomenda 1, a encomenda 1 precisa existir no seed. Se não existir, o `EnsureCreated` falha com erro de FK, e a mensagem diz qual constraint quebrou.

## Resumo do dia

:::resumo
- **FK** é a coluna; **navegação** é o objeto (ou a coleção) no C#. Navegações não viram colunas.
- **1:N**: FK no lado "muitos". `int` = obrigatório, `int?` = opcional. Fluent: `HasOne().WithMany().HasForeignKey()`.
- **1:1**: a FK fica no **dependente**; `HasForeignKey<Dependente>()` decide quem é quem; o EF cria um índice único.
- **N:N** simples: duas coleções e o EF cria a junção. **N:N com payload**: a junção vira entidade com chave composta.
- **OnDelete**: Cascade, Restrict, SetNull, ClientSetNull. Decida de propósito e cuidado com "multiple cascade paths".
- **Enums**: `int` por padrão (dê números explícitos) ou `HasConversion<string>()` para um banco legível.
- **Seed** com relacionamentos usa FKs, nunca navegações, e precisa ser coerente.
- Amanhã: consultas. Como o LINQ vira SQL, e por que a ordem das coisas importa.
:::
