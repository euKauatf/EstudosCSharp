## O caderninho do contexto

Até agora você gravou dados de um jeito quase mágico: `Add`, depois `SaveChanges`, e o `INSERT` aparece no log. Também alterou um preço, chamou `SaveChanges`, e saiu um `UPDATE` só com a coluna do preço. Você nunca escreveu "atualize a coluna Preco". Como o EF Core sabia?

A resposta é o **ChangeTracker** (rastreador de mudanças). Todo `DbContext` tem um. Pense nele como um caderninho onde o contexto anota **cada entidade que passou pelas mãos dele** e **em que situação ela está**: é nova, foi alterada, deve ser apagada, ou está do jeito que veio do banco.

O `SaveChanges` não olha para as suas variáveis. Ele abre o caderninho, lê as anotações e, para cada uma, decide que comando SQL mandar. Entender o caderninho é entender o EF Core inteiro do lado da escrita, e é o assunto de hoje.

:::frontend Você já usou um caderninho desses
Se já usou o **react-hook-form**, conhece o `formState.dirtyFields`: o formulário guarda os valores iniciais e sabe quais campos você mexeu. Ao enviar, dá para mandar só o que mudou. O ChangeTracker faz a mesma coisa, mas para objetos que vieram do banco, e o "enviar" é o `SaveChanges`.
:::

## Os cinco estados

Cada entidade que o contexto conhece tem um **estado**, um valor do enum `EntityState`:

| Estado | Significado | O que o SaveChanges faz |
|---|---|---|
| `Detached` | o contexto **não conhece** essa entidade | nada |
| `Unchanged` | igual ao que está no banco | nada |
| `Added` | nova, ainda não existe no banco | `INSERT` |
| `Modified` | existe no banco e alguma propriedade mudou | `UPDATE` (das colunas alteradas) |
| `Deleted` | existe no banco e deve ser apagada | `DELETE` |

Para ver o estado de uma entidade, use `Entry`:

```csharp
var livro = db.Livros.First(l => l.Id == 1);
Console.WriteLine(db.Entry(livro).State); // Unchanged

livro.Preco = 59.90m;
Console.WriteLine(db.Entry(livro).State); // Modified

var novo = new Livro { Titulo = "Iracema", AutorId = 2 };
Console.WriteLine(db.Entry(novo).State);  // Detached: o contexto nunca viu esse objeto

db.Livros.Add(novo);
Console.WriteLine(db.Entry(novo).State);  // Added
```

Repare no `Detached` do livro novo. Criar um objeto com `new` não avisa ninguém: para o contexto, ele simplesmente não existe até você chamar `Add` (ou `Attach`, ou `Update`, que veremos). É por isso que o `SaveChanges` não grava objetos que você só criou e esqueceu de adicionar.

E o que acontece **depois** do `SaveChanges`? O caderninho é atualizado para refletir que o banco agora está igual à memória:

- `Added` vira `Unchanged` (e a chave gerada pelo banco é preenchida no objeto)
- `Modified` vira `Unchanged`
- `Deleted` vira `Detached` (a linha não existe mais; o contexto esquece o objeto)

Rode o "Veja funcionando" desta página e acompanhe três entidades mudando de estado até o `SaveChanges`.

### Olhando o caderninho inteiro

`Entry` mostra uma entidade. Para ver todas de uma vez, o ChangeTracker tem uma visão de depuração:

```csharp
Console.WriteLine(db.ChangeTracker.DebugView.ShortView);
```

```text Saída
Livro {Id: 1} Modified
Livro {Id: -2147482647} Added
Autor {Id: 2} Unchanged
```

O `Id` negativo do livro novo é uma **chave temporária**: o contexto precisa de algum valor para identificar o objeto no caderninho antes de o banco gerar o verdadeiro. Depois do `SaveChanges`, ela é trocada pelo `Id` real. Use `LongView` no lugar de `ShortView` para ver também cada propriedade, com valor original e atual.

## Como o EF descobre o que mudou

Aqui está uma sutileza que vale entender. Quando você escreve `livro.Preco = 59.90m`, o C# simplesmente altera um campo do objeto. Não há evento, não há aviso ao contexto. A classe `Livro` é um POCO comum; ela não sabe que existe EF Core.

Então como o estado virou `Modified`? Por **comparação**. Quando uma entidade é carregada do banco, o contexto tira uma **foto** (snapshot) dos valores originais. Mais tarde, quando alguém pergunta "o que mudou?", ele compara a foto com os valores atuais, propriedade por propriedade. Esse processo se chama **DetectChanges**, e é chamado automaticamente por `SaveChanges`, por `Entry`, por `ChangeTracker.Entries()` e por mais alguns métodos.

Você pode ver as duas versões:

```csharp
var entry = db.Entry(livro);
Console.WriteLine(entry.Property(l => l.Preco).OriginalValue); // 49.90
Console.WriteLine(entry.Property(l => l.Preco).CurrentValue);  // 59.90
Console.WriteLine(entry.Property(l => l.Preco).IsModified);    // True
Console.WriteLine(entry.Property(l => l.Titulo).IsModified);   // False
```

Duas consequências práticas:

1. **O UPDATE só inclui as colunas alteradas.** Se você mudou o preço, o SQL é `UPDATE [Livros] SET [Preco] = @p0 WHERE [Id] = @p1`. O título não vai junto.
2. **Atribuir o mesmo valor não é mudança.** `livro.Preco = livro.Preco;` não gera nada. O `SaveChanges` olha, vê que a foto e o valor atual são iguais, e não manda comando nenhum (e retorna 0).

:::frontend É o "diff" do React, com objetos do banco
O React compara a árvore nova com a anterior e só mexe no DOM onde mudou. O EF compara o objeto com a foto e só manda para o banco as colunas que mudaram. Mesma ideia: diferença entre "antes" e "agora".
:::

## SaveChanges por dentro

Quando você chama `SaveChanges`, acontece mais coisa do que parece:

1. **DetectChanges**: compara tudo com as fotos e atualiza os estados.
2. **Ordena os comandos**: inserir o autor antes do livro que aponta para ele, apagar os itens antes da encomenda, e assim por diante. Você não precisa se preocupar com a ordem em que chamou `Add`.
3. **Abre uma transação**: todos os comandos rodam juntos. Se um falhar (uma FK inválida, um índice único violado), **nenhum** é aplicado.
4. **Envia em lotes**: vários comandos vão numa mesma ida ao banco quando possível.
5. **Lê de volta o que o banco gerou**: chaves `IDENTITY`, valores padrão, colunas calculadas.
6. **Atualiza o caderninho**: os estados mudam como na lista acima.
7. **Retorna um número**: quantas linhas foram afetadas.

```csharp
var autor = new Autor { Nome = "Lima Barreto" };
autor.Livros.Add(new Livro { Titulo = "Triste Fim de Policarpo Quaresma", Preco = 39.90m });
db.Autores.Add(autor);

var linhas = db.SaveChanges();
Console.WriteLine(linhas);                 // 2 (um autor e um livro)
Console.WriteLine(autor.Id);               // o id que o banco gerou
Console.WriteLine(autor.Livros[0].AutorId); // o mesmo id, preenchido sozinho
```

O item 3 é o mais importante para o dia a dia: **um `SaveChanges` é tudo ou nada**. Se você precisa que duas alterações aconteçam juntas (dar baixa no estoque e registrar a venda), coloque as duas antes do mesmo `SaveChanges`. No dia 13 você vai ver transações explícitas, para quando isso não basta.

:::atencao SaveChanges dentro de um laço
```csharp
foreach (var livro in livros)
{
    livro.Preco *= 1.10m;
    db.SaveChanges(); // uma transação e uma ida ao banco POR LIVRO
}
```
Funciona, mas é lento e perde o "tudo ou nada": se o 50º falhar, os 49 primeiros já foram gravados. Altere tudo e chame `SaveChanges` uma vez, depois do laço.
:::

## Criar: Add, AddRange e grafos

`Add` marca como `Added`. Se o objeto tiver navegações para outros objetos **novos**, eles também são marcados como `Added`: o EF percorre o **grafo** (o objeto e tudo que está pendurado nele).

```csharp
var encomenda = new Encomenda
{
    DistribuidoraId = 1,                 // distribuidora que já existe: só a FK
    Itens =
    {
        new EncomendaItem { LivroId = 3, Quantidade = 5, ValorUnitario = 30m },
        new EncomendaItem { LivroId = 8, Quantidade = 2, ValorUnitario = 45m },
    },
};
db.Encomendas.Add(encomenda); // encomenda e os dois itens ficam Added
db.SaveChanges();             // 3 INSERTs, na ordem certa, numa transação
```

Para vários objetos soltos, `AddRange` faz o mesmo que um `Add` para cada um. No SQL Server, o EF costuma juntar vários `INSERT` num único comando `MERGE`; no log isso aparece como um bloco grande, não estranhe.

:::dica Add e AddAsync
Existe `AddAsync`, mas ele quase nunca é necessário: `Add` não vai ao banco, só anota no caderninho. `AddAsync` existe para um caso raro (geradores de chave que consultam o banco antes, como HiLo). Use `Add` e guarde o `async` para o `SaveChangesAsync`.
:::

## Ler para alterar: Find, First e Single

Para alterar ou apagar, primeiro você precisa da entidade rastreada. Três formas comuns:

```csharp
var a = db.Livros.Find(1);                          // pela chave primária
var b = db.Livros.FirstOrDefault(l => l.Isbn == x); // o primeiro que satisfaz, ou null
var c = db.Livros.SingleOrDefault(l => l.Isbn == x); // o único que satisfaz, ou null; ERRO se houver dois
```

`Find` tem uma particularidade: ele **procura primeiro no caderninho**. Se a entidade com aquela chave já estiver rastreada, ele devolve o objeto da memória sem ir ao banco. Os outros dois sempre consultam o banco (e, se a entidade já estiver rastreada, devolvem **o mesmo objeto** da memória, sem sobrescrever o que você alterou).

A diferença entre `First` e `Single` é de intenção. `Single` diz "deve existir no máximo um; se houver dois, é um erro nos dados e eu quero saber". Use `Single` quando a regra de negócio garante unicidade (ISBN, CPF, placa). Use `First` quando pode haver vários e você quer qualquer um, ou o primeiro segundo uma ordem.

:::curso Erro no PDF "Métodos CRUD"
O PDF da seção 5 **troca as definições** de `FirstOrDefault` e `SingleOrDefault`. O correto é o desta página: `SingleOrDefault` lança exceção se encontrar mais de um; `FirstOrDefault` pega o primeiro e ignora o resto.
:::

## Alterar no cenário conectado

Chamamos de **cenário conectado** quando o **mesmo contexto** lê a entidade e depois salva a alteração. É o caso de um programa console, de um aplicativo desktop, ou de um único request de API que busca e altera.

```csharp
var livro = db.Livros.Find(1)!;
livro.Preco = 59.90m;
livro.Titulo = "Memórias Póstumas de Brás Cubas (edição comentada)";
db.SaveChanges();
```

```sql Gerado
UPDATE [Livros] SET [Preco] = @p0, [Titulo] = @p1
WHERE [Id] = @p2;
```

Você não chamou `Update`. Não precisa. A entidade está rastreada, a foto existe, e o `DetectChanges` faz o resto. **Chamar `db.Update(livro)` aqui seria um erro sutil**: ele marcaria **todas** as propriedades como modificadas, e o UPDATE incluiria todas as colunas, mesmo as que não mudaram.

:::frontend Conectado é o estado local
É como editar um `useState` e depois mandar salvar: o componente que leu é o mesmo que salva, e ele sabe o que mudou. O cenário desconectado, logo abaixo, é quando chega só o JSON e você não tem mais o "antes".
:::

## Apagar

```csharp
var livro = db.Livros.Find(5)!;
db.Livros.Remove(livro);  // Deleted
db.SaveChanges();         // DELETE FROM [Livros] WHERE [Id] = @p0
```

Buscar para apagar custa um `SELECT` antes do `DELETE`. Se você já sabe o id e a entidade não tem nada pendurado que o EF precise tratar, dá para apagar com um **stub**, um objeto "de mentira" que só tem a chave:

```csharp
db.Livros.Remove(new Livro { Id = 5 }); // anexa como Deleted direto
db.SaveChanges();                       // só o DELETE
```

Se o livro 5 não existir, o `SaveChanges` lança `DbUpdateConcurrencyException`: o EF esperava afetar 1 linha e afetou 0.

E a exclusão em cascata? Lembre do dia 4: ela pode acontecer em dois lugares. Se os filhos estiverem **carregados** no contexto, o próprio EF os marca como `Deleted` e manda um `DELETE` para cada um. Se não estiverem, quem apaga é o banco, pela regra `ON DELETE CASCADE` da FK. Com `Restrict`, o banco recusa e você recebe uma `DbUpdateException`.

## O cenário desconectado

Agora o caso que vai dominar a sua vida a partir do dia 11. Numa API, o fluxo é assim:

1. `GET /livros/1`: um contexto lê o livro, a API devolve JSON, **o contexto é descartado**.
2. O usuário edita na tela, no navegador. Pode levar segundos ou horas.
3. `PUT /livros/1` com o JSON alterado: **outro contexto, novinho**, recebe um objeto `Livro` montado a partir do JSON.

Para esse segundo contexto, o livro é `Detached`. Ele não tem foto, não sabe qual era o preço antigo, não sabe nem se o livro existe. Você precisa **contar** o que aconteceu. Há três jeitos.

### Update: "trate tudo como alterado"

```csharp
// livro veio do JSON: Id = 1 e todas as propriedades preenchidas
db.Livros.Update(livro);
db.SaveChanges();
```

```sql Gerado
UPDATE [Livros] SET [AutorId] = @p0, [Isbn] = @p1, [Preco] = @p2, [Titulo] = @p3
WHERE [Id] = @p4;
```

Todas as colunas, porque não há como saber quais mudaram. Funciona se o JSON trouxer **todas** as propriedades. Se o cliente (a tela que chama a API) mandar só `{ "id": 1, "preco": 59.90 }`, o título vai chegar `null` (ou vazio) e o `Update` vai gravar isso no banco. Você acabou de apagar o título do livro.

Em um grafo, `Update` tem uma regra: objetos com chave preenchida viram `Modified`, objetos com chave zerada viram `Added`. É prático e perigoso na mesma medida.

### Attach + IsModified: "só isso mudou"

```csharp
var livro = new Livro { Id = 1, Preco = 59.90m };
db.Livros.Attach(livro);                                   // Unchanged
db.Entry(livro).Property(l => l.Preco).IsModified = true;  // só o preço
db.SaveChanges();
```

```sql Gerado
UPDATE [Livros] SET [Preco] = @p0
WHERE [Id] = @p1;
```

`Attach` diz "este objeto existe no banco do jeito que está". Depois, você marca à mão as propriedades que mudaram. Nenhum `SELECT`, e o `UPDATE` é cirúrgico.

### Entry(...).State: escrevendo o estado

```csharp
db.Entry(livro).State = EntityState.Modified; // o mesmo que Update, mas só esta entidade (não percorre o grafo)
db.Entry(livro).State = EntityState.Deleted;  // o mesmo que Remove de um stub
```

:::frontend Update é PUT; Attach + IsModified é PATCH
No HTTP, `PUT` substitui o recurso inteiro e `PATCH` altera só os campos enviados. `Update` tem a semântica do PUT; `Attach` com `IsModified` tem a do PATCH. Escolher um ou outro é a mesma decisão que você já tomou no front.
:::

### O caminho mais seguro: buscar, aplicar e salvar

Na prática, a maioria das APIs faz o seguinte no `PUT`: busca a entidade (agora rastreada), copia para ela só os campos que podem ser alterados e salva. Vira um cenário **conectado dentro do request**:

```csharp
var livro = db.Livros.Find(id);
if (livro is null) return NotFound();

livro.Titulo = dados.Titulo;  // dados = o que veio do JSON
livro.Preco = dados.Preco;
// AutorId e Isbn não são alteráveis por esta tela: simplesmente não copio

db.SaveChanges(); // UPDATE só do que realmente mudou
```

Custa um `SELECT` a mais, e em troca você ganha: 404 de verdade quando o livro não existe, controle explícito de quais campos o cliente pode alterar (proteção contra **overposting**, quando alguém manda um campo que não deveria, como `"preco": 0`), e um `UPDATE` que só inclui o que mudou. É o padrão que vamos usar nos dias 10 a 12.

Existe um atalho para copiar todas as propriedades de mesmo nome de um objeto para a entidade rastreada:

```csharp
db.Entry(livro).CurrentValues.SetValues(dados);
```

Use com cuidado, pelo mesmo motivo do `Update`: ele copia **tudo** que tiver nome igual.

## O erro que todo mundo encontra

Cedo ou tarde você vai ver esta mensagem:

```text
The instance of entity type 'Livro' cannot be tracked because another instance
with the same key value for {'Id'} is already being tracked.
```

Traduzindo: "já existe no caderninho **outro objeto** com Id 1, e eu não posso ter dois". O ChangeTracker garante que, dentro de um contexto, cada linha do banco corresponde a **um único objeto** na memória (isso se chama *identity resolution*). Se você buscou o livro 1 (objeto A, rastreado) e depois tenta `Update` ou `Attach` de um objeto B, também com Id 1, o EF recusa.

Como acontece na prática:

```csharp
var original = db.Livros.Find(1);       // objeto A, rastreado
var vindoDoJson = new Livro { Id = 1, Titulo = "...", Preco = 10m }; // objeto B
db.Livros.Update(vindoDoJson);          // erro: A já ocupa a vaga do Id 1
```

Saídas: altere o objeto A (o padrão "buscar, aplicar e salvar"), ou busque com `AsNoTracking` se você só precisava ler, ou não busque antes de dar `Update`.

:::dica ChangeTracker.Clear()
Em programas que reaproveitam o mesmo contexto por muito tempo (um console com menu, como a OficinaPro), o caderninho só cresce. `db.ChangeTracker.Clear()` esvazia tudo: todas as entidades viram `Detached`. Útil entre uma operação do menu e outra, e para simular "um contexto novo" nos seus testes do cenário desconectado.
:::

## Em lote: UpdateRange, RemoveRange e o atalho de verdade

`AddRange`, `UpdateRange` e `RemoveRange` são só conveniência: equivalem a chamar o método singular para cada item. Na hora do `SaveChanges`, continua sendo **um comando por entidade** (agrupados em lotes, mas um por entidade).

Para "aumentar em 10% o preço de todos os livros do Machado", o caminho tradicional seria:

```csharp
var livros = db.Livros.Where(l => l.Autor!.Nome == "Machado de Assis").ToList(); // traz tudo
foreach (var l in livros) l.Preco *= 1.10m;
db.SaveChanges(); // um UPDATE por livro
```

Trazer todos para a memória só para mudar um número e mandar de volta. Com mil livros, mil objetos e mil `UPDATE`s.

### ExecuteUpdate e ExecuteDelete

Desde o EF Core 7 existe o atalho de verdade: um único comando SQL, direto no banco, sem carregar nada.

```csharp
var afetados = db.Livros
    .Where(l => l.Autor!.Nome == "Machado de Assis")
    .ExecuteUpdate(s => s.SetProperty(l => l.Preco, l => l.Preco * 1.10m));
```

```sql Gerado
UPDATE [l]
SET [l].[Preco] = [l].[Preco] * 1.1
FROM [Livros] AS [l]
INNER JOIN [Autores] AS [a] ON [l].[AutorId] = [a].[Id]
WHERE [a].[Nome] = N'Machado de Assis'
```

Leia o `SetProperty` assim: "na propriedade `Preco`, coloque o valor `Preco * 1.10`". O segundo argumento pode ser um valor fixo (`SetProperty(l => l.Ativo, false)`) ou uma expressão que usa a própria linha, como acima. Encadeie vários `SetProperty` para mudar várias colunas.

`ExecuteDelete` é o irmão para apagar:

```csharp
db.Encomendas.Where(e => e.Data < new DateTime(2020, 1, 1)).ExecuteDelete();
```

São rápidos, mas eles **passam por fora do caderninho**, e isso tem consequências que você precisa conhecer:

- **Executam na hora.** Não esperam o `SaveChanges` e não fazem parte da transação dele.
- **Não atualizam entidades já rastreadas.** Se o livro 1 estava carregado com preço 50, continua mostrando 50 na memória depois do `ExecuteUpdate`, mesmo que no banco já seja 55.
- **Não fazem cascata pelo EF.** O `ExecuteDelete` só conta com o `ON DELETE` do banco. Com `Restrict`, ele falha se houver filhos.
- **Não mexem em navegações.** Só colunas da própria tabela.

:::dica Novidade do EF Core 10
Até o EF Core 9, o argumento do `ExecuteUpdate` precisava ser uma *expression tree*, o que impedia `if` dentro dele. No EF Core 10 ele aceita uma lambda comum, então dá para montar os `SetProperty` condicionalmente (por exemplo, só atualizar o título se ele veio preenchido). Os exemplos do curso, com EF 9, continuam funcionando.
:::

Quando usar cada um? `SaveChanges` para o fluxo normal do sistema, em que as regras de negócio rodam nos objetos. `ExecuteUpdate`/`ExecuteDelete` para operações em massa e simples, em que carregar entidade por entidade seria desperdício.

## As versões Async

Quase todo método que vai ao banco tem uma versão `Async`: `ToListAsync`, `FirstOrDefaultAsync`, `SingleOrDefaultAsync`, `FindAsync`, `CountAsync`, `AnyAsync`, `SaveChangesAsync`, `ExecuteUpdateAsync`, `ExecuteDeleteAsync`. Os de consulta vêm do namespace `Microsoft.EntityFrameworkCore`.

```csharp
var livros = await db.Livros.Where(l => l.Preco > 50).ToListAsync();
livros[0].Preco = 60m;
await db.SaveChangesAsync();
```

Você viu `async`/`await` no dia 1: `await` espera uma tarefa terminar sem bloquear o programa. Num programa com tela, isso evita que a janela congele enquanto espera. No servidor, o motivo é outro: o `await` existe para não desperdiçar **threads**: enquanto o banco processa a consulta, a thread que atendia aquele request fica livre para atender outro. Uma API que espera o banco de forma síncrona segura uma thread parada por request, e sob carga fica sem threads muito antes de o banco ficar sem fôlego.

Num console como a OficinaPro, a diferença de desempenho é nenhuma. Mas é o hábito que você vai levar para a API, então vale começar já.

:::atencao Um contexto, uma operação de cada vez
O `DbContext` **não** é seguro para uso simultâneo. Isto dá erro:
```csharp
var t1 = db.Livros.ToListAsync();
var t2 = db.Autores.ToListAsync();
await Task.WhenAll(t1, t2); // InvalidOperationException: a second operation was started...
```
Disparar várias tarefas e esperar todas com `Task.WhenAll` é ótimo para coisas independentes (como baixar dois arquivos), mas com o mesmo contexto, sempre faça `await` de uma antes de começar a outra. (Paralelismo de verdade exige um contexto para cada tarefa.)
:::

## Quanto tempo vive um contexto

Tudo isso leva a uma regra de projeto: **um contexto deve viver o tempo de uma unidade de trabalho**. Uma tela, uma operação, um request. Motivos:

- O caderninho cresce a cada consulta rastreada, e o `DetectChanges` fica mais lento quanto mais entidades houver.
- Dados rastreados envelhecem: o que você carregou há dez minutos pode já ter mudado no banco.
- Um erro no `SaveChanges` deixa entidades em estados inconsistentes no caderninho.

Numa API, isso vem de graça: o ASP.NET Core cria um contexto por request e o descarta no fim (dia 11). No console da OficinaPro, um `using var db = new OficinaContext();` dentro de cada opção do menu resolve.

## Resumo do dia

:::resumo
- O **ChangeTracker** anota cada entidade que o contexto conhece e o **estado** dela: Detached, Unchanged, Added, Modified, Deleted.
- Mudanças são descobertas por **comparação com a foto** (DetectChanges). UPDATE só das colunas alteradas; atribuir o mesmo valor não gera nada.
- `SaveChanges`: ordena os comandos, roda tudo numa **transação**, lê as chaves geradas, atualiza os estados e retorna as linhas afetadas.
- `Find` procura primeiro na memória. `Single` reclama de duplicados; `First` não.
- **Conectado**: altere a entidade rastreada e salve, sem `Update`. **Desconectado**: `Update` (tudo), `Attach` + `IsModified` (só o que mudou), ou o padrão buscar-aplicar-salvar.
- Dois objetos com a mesma chave no mesmo contexto: erro de *identity resolution*.
- `ExecuteUpdate`/`ExecuteDelete`: um comando, sem carregar, sem `SaveChanges`, sem atualizar a memória.
- Use as versões **Async**, uma operação por vez no mesmo contexto, e contextos de vida curta.
- Amanhã: o banco deixa de ser recriado do zero. Chegam as **migrations**.
:::
