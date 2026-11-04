## Antes de começar: para quem é este plano

Este plano foi escrito para quem está **começando no .NET**, venha de onde vier. Só uma coisa é suposta: que você já tenha escrito algum código, em qualquer linguagem (Python, Java, JavaScript, C, PHP, o que for), e saiba o que são variáveis, `if`, laços de repetição e funções. Tudo o que vem depois disso é explicado aqui, devagar.

Ao longo das lições aparecem caixas azuis chamadas **"Para quem vem do frontend"**. Elas comparam as ideias novas com JavaScript, TypeScript e React, para quem já trabalha com isso. São um atalho, não um requisito: **o texto principal nunca depende delas**. Se você não vem do frontend, pode pular essas caixas, ou escondê-las de vez pelo botão **Front**, no topo da página (ele fica azul quando elas estão visíveis).

## Por que começar pelo C#, e não direto pelo EF Core

O EF Core (a ferramenta que fala com o banco de dados, assunto principal destas duas semanas) é escrito em C# e usa recursos do C# o tempo todo: classes, propriedades, tipos genéricos (`DbSet<Livro>`), lambdas (`l => l.Preco > 50`), `async/await`, `null` com ponto de interrogação. Se você tentar aprender EF Core sem estar à vontade com esses recursos, cada linha vira duas dúvidas ao mesmo tempo: "o que o EF está fazendo aqui?" e "que sintaxe é essa?". É o que torna tantos cursos cansativos.

Então hoje separamos as duas coisas. **Hoje é só C#.** Amanhã, com a linguagem no lugar, o EF Core entra e você só precisa pensar nele.

:::frontend O mapa mental do dia
Se você vem do JavaScript/TypeScript, guarde esta tabela. Quase tudo de hoje cabe nela.

| No mundo do frontend | No mundo .NET |
|---|---|
| Node.js (roda o JavaScript fora do navegador) | .NET Runtime (roda o código C# compilado) |
| `npm` / `npx` | `dotnet` (a CLI) |
| `package.json` | arquivo `.csproj` |
| pacote do npm | pacote do **NuGet** |
| monorepo com workspaces | **solution** (`.slnx`) com vários projetos |
| `import { x } from './y'` | `using Namespace;` |
| TypeScript com `strict: true` | C# com `<Nullable>enable</Nullable>` |
| `array.filter().map()` | LINQ: `lista.Where().Select()` |
| `Promise<T>` | `Task<T>` |
:::

## O que é o .NET, sem mistério

Um computador não entende C# diretamente. Entre o código que você escreve e o programa rodando, há dois passos:

1. Você escreve código C# em arquivos `.cs`.
2. O **compilador** do C# lê esse código, confere se ele está correto e o transforma num formato intermediário: um arquivo `.dll`, que contém o que se chama de IL (*Intermediate Language*).
3. O **runtime** do .NET carrega essa `.dll` e executa. Enquanto executa, ele ainda traduz o IL para instruções do seu processador (isso se chama JIT, *just in time*), mas você não precisa se preocupar com isso.

Para fazer tudo isso, você instala o **.NET SDK** (o kit de desenvolvimento). Ele traz o compilador, o runtime e a ferramenta de linha de comando `dotnet`, que você vai usar para criar projetos, compilar, rodar e instalar pacotes. Abra um terminal e confira:

```bash
dotnet --version
```

Deve aparecer algo como `10.0.402`. O primeiro número é o que importa: **.NET 10**. O curso do Macoratti usa o .NET 9; tudo o que ele mostra funciona igual no 10.

:::dica O compilador é seu aliado
O C# é uma linguagem de **tipagem estática**: o compilador confere os tipos de tudo antes de o programa existir. Se você tentar guardar um texto numa variável de número, **o código nem compila**. Isso parece chato no começo, mas é a melhor coisa da linguagem: uma classe inteira de bugs simplesmente não chega a existir. Acostume-se a ler a lista de erros do compilador como uma ajuda, não como uma bronca.
:::

:::frontend O mesmo esquema do TypeScript
É o caminho TypeScript → `tsc`/Vite → JavaScript → navegador ou Node. A diferença: no JavaScript, um erro de tipo só aparece quando o código roda (ou no editor, com TypeScript); no C#, ele impede a compilação.
:::

## Solution, projeto e o arquivo .csproj

No .NET, o código é organizado em dois níveis:

- Um **projeto** é uma pasta com um arquivo `.csproj`. Cada projeto gera **uma** saída: um executável (um app console, uma API) ou uma biblioteca (`.dll`) que outros projetos usam.
- Uma **solution** é um arquivo (`.slnx` no .NET 10; versões antigas usavam `.sln`) que agrupa vários projetos de um mesmo sistema. É ela que você abre no Visual Studio.

Por que vários projetos em vez de um só? Porque cada projeto pode **depender** de outro, e essa dependência é explícita e numa direção só. Daqui a alguns dias isso vai virar o coração da Clean Architecture: o projeto das regras de negócio não pode depender do projeto do banco de dados, e o compilador garante isso para você.

Veja como é um `.csproj` mínimo de um app console:

```xml MinhaBiblioteca.Console.csproj
<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net10.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
  </PropertyGroup>

  <ItemGroup>
    <ProjectReference Include="..\MinhaBiblioteca.Domain\MinhaBiblioteca.Domain.csproj" />
  </ItemGroup>

</Project>
```

É um arquivo XML: informações entre marcações `<Assim>...</Assim>`. Linha por linha:

- `OutputType` igual a `Exe` diz que este projeto gera um programa que pode ser executado. Uma biblioteca não tem essa linha.
- `TargetFramework` diz para qual versão do .NET o projeto é compilado.
- `ImplicitUsings` liga uns `using` automáticos (como `System` e `System.Linq`), para você não precisar escrevê-los em todo arquivo. Já já você vê o que é um `using`.
- `Nullable` liga a checagem de nulos, que o compilador usa para evitar o erro mais comum de toda a programação (tem uma seção só para isso mais abaixo). **Sempre deixe ligado.**
- `ProjectReference` diz que este projeto usa o código de outro projeto da solution.

Quando você adicionar um **pacote** (código pronto, publicado por outras pessoas no repositório **NuGet**; amanhã vamos adicionar o EF Core), aparece outra linha no `ItemGroup`: `<PackageReference Include="Nome.Do.Pacote" Version="10.0.0" />`.

:::frontend package.json e workspaces
O `.csproj` faz o papel do `package.json`: o `PackageReference` é uma linha no `dependencies`, e o `ProjectReference` é como `"meu-pacote": "workspace:*"` num monorepo. A solution é a raiz do monorepo.
:::

:::pratica Criando uma solution pelo terminal
Você não precisa do Visual Studio para isso. Num terminal, dentro de uma pasta de rascunho:

```bash
dotnet new sln -n MinhaBiblioteca
dotnet new classlib -n MinhaBiblioteca.Domain
dotnet new console -n MinhaBiblioteca.Console
dotnet sln add MinhaBiblioteca.Domain MinhaBiblioteca.Console
dotnet add MinhaBiblioteca.Console reference MinhaBiblioteca.Domain
dotnet build
```

Em ordem: cria a solution; cria um projeto de biblioteca; cria um projeto console; coloca os dois na solution; faz o console referenciar a biblioteca; compila tudo. No fim deve aparecer "Compilação com êxito" e "0 Aviso(s)". Abra a pasta no editor e olhe os arquivos que nasceram.
:::

## O primeiro programa, linha por linha

Abra o `Program.cs` do projeto console. Ele vem assim:

```csharp Program.cs
// See https://aka.ms/new-console-template for more information
Console.WriteLine("Hello, World!");
```

A primeira linha começa com `//`: é um **comentário**, um texto para humanos que o compilador ignora. A segunda é o programa inteiro: escreve "Hello, World!" no terminal.

Isso se chama **top-level statements**: o C# moderno deixa você escrever código solto no arquivo principal, como num script. Por baixo, o compilador embrulha esse código num método `Main`, que é o ponto de entrada de todo programa C# (o lugar por onde a execução começa). Em código antigo, e nos exemplos de alguns cursos, você vai ver a versão longa:

```csharp Program.cs (forma antiga, mesma coisa)
class Program
{
    static void Main()
    {
        Console.WriteLine("Hello, World!");
    }
}
```

`Console` é uma **classe** que vem com o .NET (classes são explicadas daqui a pouco). `WriteLine` é um **método** dela, uma função que pertence à classe, que escreve uma linha no terminal. O ponto entre os dois (`Console.WriteLine`) quer dizer "o `WriteLine` que está dentro de `Console`".

Para rodar:

```bash
dotnet run --project MinhaBiblioteca.Console
```

Repare em três detalhes de sintaxe que vão aparecer o tempo todo:

1. **Toda instrução termina com `;`**. Esquecer um é o erro de compilação mais comum da primeira semana.
2. **Strings (textos) usam aspas duplas**. Aspas simples são para um único caractere (`'A'` é um `char`, não uma string).
3. **Maiúsculas importam e seguem uma convenção**: métodos, classes e propriedades começam com letra maiúscula, e cada palavra nova também (`WriteLine`, `Console`, `PrecoDeVenda`). Isso se chama **PascalCase**. Variáveis locais e parâmetros começam com minúscula (`preco`, `livro`, `precoDeVenda`): **camelCase**. `Preco` e `preco` são nomes diferentes para o compilador.

:::frontend console.log e ponto e vírgula
`Console.WriteLine` é o `console.log`. O ponto e vírgula, opcional no JavaScript, aqui é obrigatório. E onde o JavaScript usa camelCase para quase tudo, o C# usa PascalCase para tudo o que é "público".
:::

## Tipos: cada valor tem um, e ele não muda

Em C#, toda variável tem um **tipo**, que diz que tipo de valor ela guarda: um número inteiro, um texto, uma data. O tipo é decidido quando a variável é declarada e **nunca muda**. E não há como "escapar" do tipo: se o compilador não consegue provar que o valor cabe, o programa não compila.

Os tipos que você mais vai usar:

| C# | Para que serve | Exemplo |
|---|---|---|
| `int` | número inteiro | `int paginas = 320;` |
| `long` | inteiro muito grande | `long visitas = 9_000_000_000;` |
| `decimal` | **dinheiro** e valores exatos | `decimal preco = 89.90m;` |
| `double` | número com casas, para cálculos científicos | `double nota = 8.5;` |
| `bool` | verdadeiro ou falso | `bool ativo = true;` |
| `string` | texto | `string titulo = "Dom Casmurro";` |
| `char` | um caractere | `char letra = 'A';` |
| `DateTime` | data e hora | `DateTime agora = DateTime.Now;` |
| `DateOnly` | só a data | `DateOnly nascimento = new(1999, 5, 20);` |
| `Guid` | identificador único | `Guid id = Guid.NewGuid();` |

Leia a declaração da esquerda para a direita: `int paginas = 320;` é "uma variável do tipo `int`, chamada `paginas`, que começa valendo 320". O `_` em `9_000_000_000` é só um separador visual, como o ponto de milhar.

:::atencao Dinheiro é decimal, nunca double
Computadores guardam números com casas decimais de dois jeitos. O `double` guarda em base 2, e por isso não consegue representar exatamente valores como 0,1: `0.1 + 0.2` dá `0.30000000000000004`. Para física e estatística, essa diferença minúscula não importa. Para dinheiro, importa: os centavos começam a "sumir" ou "aparecer". O `decimal` guarda em base 10 e faz conta do jeito que um contador espera. O `m` no fim de `89.90m` diz ao compilador "este número é decimal". Sem o `m`, ele acha que é `double` e reclama.

Regra para a quinzena inteira: **preço, salário, valor total, desconto: sempre `decimal`.**
:::

:::frontend Os tipos do TypeScript, mas de verdade
No TypeScript, os tipos existem só na hora de compilar e somem no JavaScript final, e o `any` deixa escapar qualquer coisa. No C#, os tipos existem durante a execução e não há `any` (existe um `dynamic`, mas finja que ele não existe). O `number` do JavaScript se divide em vários tipos aqui (`int`, `long`, `decimal`, `double`), e o `Date` vira `DateTime`, `DateOnly` ou `TimeOnly`. E sim, o `0.1 + 0.2` do JavaScript é exatamente o problema do `double`.
:::

### var: o tipo continua lá, você só não escreve

Escrever o tipo toda vez é repetitivo quando ele é óbvio pelo valor. A palavra `var` pede ao compilador que **deduza** o tipo:

```csharp
var titulo = "Memórias Póstumas";   // o compilador deduz: string
var paginas = 368;                  // int
var preco = 54.90m;                 // decimal

titulo = 42; // ERRO de compilação: não dá para colocar um int numa string
```

O tipo é deduzido pelo valor inicial e **fica fixo para sempre**. `var` não quer dizer "variável de qualquer tipo"; quer dizer "compilador, descubra o tipo por mim".

:::frontend Não é o var do JavaScript
É como o `let` do TypeScript com inferência de tipo. Nada a ver com o `var` do JavaScript antigo, que aceitava qualquer coisa.
:::

### Convertendo texto em número

Tudo o que o usuário digita chega como texto, inclusive números. Para transformar `"42"` no número 42:

```csharp
int quantidade = int.Parse("42");            // lança exceção se o texto não for número
decimal valor = decimal.Parse("89.90", CultureInfo.InvariantCulture);

// a forma segura: devolve true/false em vez de explodir
if (int.TryParse("abc", out int numero))
    Console.WriteLine($"Deu certo: {numero}");
else
    Console.WriteLine("Isso não é um número");
```

Três novidades aí:

- Uma **exceção** é a forma do C# de dizer "algo deu errado e eu não sei continuar". Se ninguém tratar, o programa para com uma mensagem de erro. `int.Parse("abc")` lança uma.
- `$"Deu certo: {numero}"` é uma **string interpolada**: com `$` antes das aspas, o que estiver entre chaves é trocado pelo valor. Se `numero` vale 42, o texto vira `"Deu certo: 42"`.
- `out int numero` declara uma variável que o método `TryParse` vai preencher. É um jeito de um método devolver mais de um resultado (aqui: deu certo ou não, e o número). Por enquanto, só reconheça o padrão `TryParse(texto, out var resultado)`.

:::frontend Number() e template strings
`int.Parse` é o `Number("42")`/`parseInt`, só que lança exceção em vez de devolver `NaN`. A string interpolada é a template string (`` `Deu certo: ${numero}` ``), com `$` antes das aspas e chaves sem cifrão. O `out` não tem equivalente no JavaScript.
:::

## Classes e propriedades: os objetos do C#

Uma variável `int` guarda um número. Mas um livro não é um número: é um conjunto de informações (título, preço, quantidade de páginas) que andam juntas. Para isso existem os **objetos**, e em C# todo objeto nasce de uma **classe**. A classe é o molde: diz quais informações um livro tem e de que tipo. Cada livro concreto ("Dom Casmurro", R$ 39,90) é um objeto feito a partir desse molde.

```csharp Livro.cs
namespace MinhaBiblioteca.Domain;

public class Livro
{
    public int Id { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string? Subtitulo { get; set; }
    public decimal Preco { get; set; }
    public int Paginas { get; set; }
    public bool Disponivel { get; set; } = true;
}
```

Vamos devagar, porque **essa forma de escrever classe vai aparecer em todos os 14 dias**.

- `public class Livro` declara uma classe pública (visível para outros projetos) chamada `Livro`.
- `public int Id { get; set; }` é uma **propriedade**: uma informação que cada livro carrega. Ela parece uma variável, mas é um par de métodos escondidos: `get` (ler) e `set` (escrever). Por que não uma variável simples? Porque depois você pode trocar o `set` por uma regra (validar, tornar privado) sem mudar quem usa a classe. Por convenção, tudo o que é público numa classe C# é propriedade.
- `= string.Empty` é um **valor inicial** (um texto vazio). Sem ele, a propriedade começaria como `null`, e o compilador reclamaria (já explico por quê).
- `string?` com interrogação diz "**este texto pode ser nulo**", ou seja, pode não existir. O subtítulo é opcional.
- `= true` no `Disponivel` faz todo livro novo nascer disponível.

E para criar e usar um livro:

```csharp Program.cs
using MinhaBiblioteca.Domain;

var livro = new Livro
{
    Id = 1,
    Titulo = "Dom Casmurro",
    Preco = 39.90m,
    Paginas = 256
};

livro.Preco = livro.Preco * 0.9m; // 10% de desconto
Console.WriteLine($"{livro.Titulo} custa {livro.Preco}");
```

`new Livro` cria um objeto novo a partir da classe. O bloco entre chaves logo depois se chama **object initializer** e preenche as propriedades na criação. Os nomes precisam existir na classe, e os tipos precisam bater: `Preco = "caro"` não compila. Depois de criado, você lê e altera cada propriedade com o ponto: `livro.Preco`.

:::frontend Classe do C# × objeto literal e interface do TypeScript
No JavaScript, você cria um objeto "do nada": `const livro = { titulo: 'X', preco: 10 }`, e no TypeScript descreveria o formato com `interface Livro { titulo: string; preco: number }`. A classe do C# faz as duas coisas: descreve o formato **e** cria o objeto de verdade, com valores iniciais e, mais para frente, com comportamento (métodos). O C# também tem `interface`, mas ela serve para outra coisa: descrever o que uma classe **sabe fazer** (dias 9 e 10).
:::

### Construtores e propriedades obrigatórias

Às vezes você quer garantir que um objeto nunca exista "pela metade", por exemplo, um autor sem nome. Duas formas:

```csharp
// 1) required: o object initializer é obrigado a preencher
public class Autor
{
    public required string Nome { get; set; }
    public string? Pais { get; set; }
}

var a1 = new Autor { Nome = "Machado de Assis" }; // ok
var a2 = new Autor { Pais = "Brasil" };           // ERRO: faltou Nome

// 2) construtor: um método especial que roda no "new"
public class Emprestimo
{
    public Emprestimo(int livroId, string leitor)
    {
        LivroId = livroId;
        Leitor = leitor;
        DataRetirada = DateTime.Now;
    }

    public int LivroId { get; private set; }
    public string Leitor { get; private set; }
    public DateTime DataRetirada { get; private set; }
}

var e = new Emprestimo(1, "Ana");
e.Leitor = "Outro"; // ERRO: o set é privado, só a própria classe muda
```

O **construtor** é o método com o mesmo nome da classe. Ele roda no momento do `new` e recebe os dados obrigatórios como parâmetros (`new Emprestimo(1, "Ana")`). Assim, não existe empréstimo sem livro e sem leitor.

O `private set` quer dizer "qualquer um pode **ler**, mas só a própria classe pode **alterar**". É o primeiro passo de algo que vamos aprofundar no dia 9 (o domínio rico): **a própria classe protege seus dados**. Por enquanto, entenda só a mecânica.

## Null e o ponto de interrogação

`null` quer dizer "nenhum valor": a variável existe, mas não aponta para nada. Ele é a origem do erro mais comum da programação: tentar usar algo que não existe (pedir o tamanho de um texto que é `null`, por exemplo). No C#, esse erro se chama `NullReferenceException`, e o programa para.

Para evitá-lo, o C# moderno faz o compilador vigiar os nulos. Com `<Nullable>enable</Nullable>` ligado:

- `string` significa "**nunca** nulo".
- `string?` significa "pode ser nulo".

Se você declara `public string Titulo { get; set; }` sem valor inicial, o compilador avisa: **CS8618, "propriedade não anulável precisa conter um valor não nulo ao sair do construtor"**. Traduzindo: "você prometeu que nunca é nulo, mas ela nasce nula". As saídas são as que você já viu: dar um valor inicial (`= string.Empty`), usar `required`, preencher no construtor, ou admitir que pode ser nulo (`string?`).

:::atencao Aviso não é erro, mas trate como se fosse
O CS8618 é um **aviso** (*warning*): o programa compila mesmo assim. Nas tarefas do projeto o cliente exige **zero warnings**. Um aviso de nulo hoje é um `NullReferenceException` amanhã, com o sistema rodando.
:::

Para lidar com valores que podem ser nulos, o C# tem alguns operadores curtos:

```csharp
string? subtitulo = livro.Subtitulo;

int? tamanho = subtitulo?.Length;              // ?.  se for nulo, o resultado é nulo (em vez de erro)
string texto = subtitulo ?? "(sem subtítulo)"; // ?? usa o valor da direita se o da esquerda for nulo
subtitulo ??= "Romance";                       // ??= só atribui se for nulo

string certeza = subtitulo!;                   // !  "confia em mim, não é nulo" (use quase nunca)
```

O `!` desliga o aviso, mas não protege nada: se o valor for nulo, o programa quebra do mesmo jeito. Ele existe para casos raros em que você sabe mais que o compilador. Se você se pegar usando `!` toda hora, algo no modelo está errado.

Repare também no `int?`. Tipos como `int`, `decimal` e `bool` (os **tipos de valor**, explicados a seguir) nunca podem ser nulos. Se você precisa de "um número que pode não existir" (por exemplo, a data de devolução de um empréstimo que ainda não voltou), use `int?`, `decimal?`, `DateTime?`.

:::frontend É o strictNullChecks
Com Nullable ligado, o C# se comporta como o TypeScript com `strictNullChecks`: `string` não aceita `null`, `string?` aceita (como `string | null`). Os operadores `?.`, `??` e `??=` são os mesmos do JavaScript moderno, e o `!` é o *non-null assertion*. O `NullReferenceException` é o "Cannot read properties of undefined" do C#.
:::

## Tipos de valor e tipos de referência

Essa diferença é sutil, mas explica muito comportamento que vai parecer estranho.

- **Tipos de valor** (`int`, `decimal`, `bool`, `DateTime`, `struct`, `enum`): a variável guarda o valor em si. Atribuir de uma variável para outra **copia** o valor.
- **Tipos de referência** (toda `class`, `string`, listas, arrays): o objeto mora num lugar da memória, e a variável guarda o **endereço** desse lugar. Atribuir copia o endereço, e as duas variáveis passam a apontar para o mesmo objeto.

```csharp
int a = 10;
int b = a;
b = 20;
Console.WriteLine(a); // 10: b era uma cópia

var livro1 = new Livro { Titulo = "Iracema" };
var livro2 = livro1;
livro2.Titulo = "O Guarani";
Console.WriteLine(livro1.Titulo); // O Guarani: é o MESMO objeto
```

Pense em duas pessoas com o mesmo endereço anotado num papel: se uma delas pinta a casa, a outra, ao chegar lá, encontra a casa pintada. Essa ideia vai voltar com força no dia 7: o EF Core guarda referências para os seus objetos e percebe quando você muda uma propriedade.

:::frontend Isso você já conhece
É exatamente o que acontece no JavaScript com números (cópia) e objetos (referência). Por isso no React você faz `setLivro({ ...livro, titulo: 'X' })` em vez de mudar o objeto: mudar o objeto muda para todo mundo que tem a referência.
:::

## Coleções: List, Dictionary e arrays

Quase todo programa trabalha com **vários** objetos ao mesmo tempo: uma lista de livros, o estoque de cada livro. Para isso existem as coleções:

```csharp
// Array: tamanho fixo, definido na criação
int[] notas = { 7, 8, 10 };
Console.WriteLine(notas.Length); // 3

// List<T>: cresce e diminui, é o que você mais vai usar
var livros = new List<Livro>();
livros.Add(new Livro { Id = 1, Titulo = "Dom Casmurro", Preco = 39.90m });
livros.Add(new Livro { Id = 2, Titulo = "Iracema", Preco = 29.90m });
Console.WriteLine(livros.Count); // 2

// Dictionary<TChave, TValor>: busca um valor por uma chave
var estoque = new Dictionary<string, int>
{
    ["ISBN-001"] = 3,
    ["ISBN-002"] = 0
};
estoque["ISBN-003"] = 7;
if (estoque.TryGetValue("ISBN-002", out var qtd))
    Console.WriteLine($"Tem {qtd}");

// percorrendo: "para cada livro l na lista livros, faça..."
foreach (var l in livros)
    Console.WriteLine($"{l.Id} - {l.Titulo}");
```

O `<Livro>` em `List<Livro>` é um **tipo genérico**: a `List` funciona com qualquer tipo, e o que vai entre `< >` diz qual. `List<Livro>` só aceita livros; `List<int>`, só números. Tentar `livros.Add(42)` não compila. Amanhã você vai ver `DbSet<Livro>`, que segue a mesma lógica: "um conjunto de livros que mora no banco".

Repare que `Length` é do array e `Count` é da List. Pequenas diferenças assim confundem no começo; o editor completa para você.

:::frontend Array, Map e genéricos
`List<Livro>` é o `Livro[]`/`Array<Livro>` do TypeScript, e o `Dictionary<string, int>` é o `Map<string, number>` (ou o "objeto usado como mapa"). Os genéricos funcionam igual.
:::

## LINQ: perguntas sobre coleções

Esta é a parte mais importante do dia, porque **o EF Core inteiro é consultado com LINQ**. LINQ (*Language Integrated Query*) é um conjunto de métodos para fazer perguntas a coleções: "quais livros custam mais de 30?", "qual o preço total?", "existe algum grátis?".

Antes, uma peça que o LINQ usa o tempo todo: a **lambda**. É uma função pequena, sem nome, escrita no lugar onde é usada:

```csharp
l => l.Preco > 30
```

Leia assim: "dado um `l`, devolva se o preço de `l` é maior que 30". À esquerda da seta `=>` vem o parâmetro; à direita, o resultado. O LINQ chama essa função para cada item da coleção.

```csharp
var caros = livros
    .Where(l => l.Preco > 30)        // só os que passam no teste
    .OrderBy(l => l.Titulo)          // em ordem de título
    .Select(l => l.Titulo)           // de cada um, pegue só o título
    .ToList();                       // transforme o resultado numa List

decimal total = livros.Sum(l => l.Preco);              // soma dos preços
bool temGratis = livros.Any(l => l.Preco == 0);        // existe algum?
bool todosDisponiveis = livros.All(l => l.Disponivel); // todos passam?
int quantos = livros.Count(l => l.Paginas > 300);      // quantos passam?

Livro primeiro = livros.First();                           // o primeiro (erro se a lista estiver vazia)
Livro? achado = livros.FirstOrDefault(l => l.Id == 99);    // o primeiro que passa, ou null
```

Os métodos se **encadeiam**: o resultado de um é a entrada do próximo. A primeira consulta se lê de cima para baixo como uma frase: "dos livros, onde o preço é maior que 30, ordenados por título, selecione o título, como lista".

Os métodos que você mais vai usar:

| Método | O que faz |
|---|---|
| `Where` | filtra: mantém só os itens que passam no teste |
| `Select` | transforma cada item em outra coisa |
| `OrderBy` / `OrderByDescending` / `ThenBy` | ordena (crescente, decrescente, critério de desempate) |
| `First` / `FirstOrDefault` | o primeiro item (que passa no teste) |
| `Any` / `All` | existe algum? / todos passam? |
| `Count`, `Sum`, `Min`, `Max`, `Average` | contam e calculam |
| `Skip(10).Take(10)` | pula 10 e pega os 10 seguintes (paginação) |
| `SelectMany` | junta listas de listas numa lista só |

:::frontend É o filter/map/reduce
Se você já fez `livros.filter(l => l.preco > 30).map(l => l.titulo)`, você já sabe 80% de LINQ. `Where` = `filter`, `Select` = `map`, `FirstOrDefault` = `find`, `Any`/`All` = `some`/`every`, `Sum` = `reduce` somando, `Skip/Take` = `slice`, `SelectMany` = `flatMap`. A lambda é a arrow function, com a mesma seta.
:::

:::atencao First × FirstOrDefault × Single
- `First()` pega o primeiro e **lança exceção** se não houver nenhum.
- `FirstOrDefault()` pega o primeiro ou devolve `null` (para classes) se não houver nenhum.
- `Single()` exige que exista **exatamente um**; se houver zero ou mais de um, exceção.
- `SingleOrDefault()` aceita zero (devolve null), mas lança exceção se houver mais de um.

Um dos PDFs do curso troca as definições de `FirstOrDefault` e `SingleOrDefault`. A explicação acima é a correta.
:::

### O detalhe mais importante do LINQ: ele espera

`livros.Where(...)` **não filtra nada na hora**. Ele devolve uma "receita" de consulta: a descrição do que fazer. A receita só é executada quando alguém precisa dos dados: num `foreach`, num `ToList()`, num `Count()`, num `First()`.

```csharp
var consulta = livros.Where(l => l.Preco > 30); // nada aconteceu ainda
livros.Add(new Livro { Titulo = "Novo", Preco = 99m });
var resultado = consulta.ToList();               // AGORA filtra, e o "Novo" entra
```

Isso se chama **execução adiada** (*deferred execution*). Em memória parece só uma curiosidade. No dia 5 vai ser **a** chave para entender o EF Core: enquanto a receita não executa, o EF pode traduzi-la inteira para a linguagem do banco de dados (SQL) e mandar o banco fazer o trabalho.

:::frontend A diferença para o filter
No JavaScript, `livros.filter(...)` executa na hora e devolve um array novo. O LINQ, não: ele se parece mais com uma consulta montada aos poucos, que só roda quando alguém pede o resultado.
:::

## async/await: esperar sem travar

Algumas operações demoram: falar com um banco de dados, chamar outro sistema pela internet, ler um arquivo grande. Enquanto esperam, o programa não está fazendo nada de útil. Se ele simplesmente ficar parado, ninguém mais é atendido nesse tempo.

A **programação assíncrona** resolve isso. Um método assíncrono começa a operação demorada e devolve na hora uma `Task`: um objeto que representa "um resultado que vai ficar pronto mais tarde". O `await` diz "espere essa Task terminar e me dê o resultado, mas, enquanto isso, deixe o computador fazer outras coisas".

```csharp
public async Task<List<Livro>> CarregarLivrosAsync()
{
    await Task.Delay(1000); // espera 1 segundo sem travar nada
    return new List<Livro> { new Livro { Titulo = "Iracema" } };
}

var lista = await CarregarLivrosAsync();
Console.WriteLine(lista.Count);
```

As regras de escrita:

- Um método assíncrono tem `async` na declaração e devolve `Task<T>` (se tiver um resultado do tipo `T`) ou só `Task` (se não tiver resultado).
- Dentro dele, `await` espera outras operações assíncronas.
- Por convenção, o nome termina em **Async**. Quando você vir `ToListAsync()` e `SaveChangesAsync()` no EF Core, é isso: a versão que devolve uma `Task`.

:::frontend Task é a Promise
`Task<T>` é a `Promise<T>`, e o `async/await` funciona igual (o C# o criou; o JavaScript adotou depois). `async function f(): Promise<Livro[]>` vira `async Task<List<Livro>> FAsync()`, e `Promise.all([a, b])` vira `Task.WhenAll(a, b)`.
:::

:::dica Não precisa dominar hoje
Até o dia 6 vamos usar as versões síncronas do EF Core (`ToList`, `SaveChanges`) para não misturar assuntos. No dia 7, com a API se aproximando, tudo vira `async`. Hoje basta reconhecer `Task<T>` e `await`.
:::

## Namespaces, using e quem enxerga o quê

Num sistema grande há milhares de classes, e duas delas podem ter o mesmo nome. O C# organiza as classes em **namespaces**: "sobrenomes" que agrupam classes relacionadas e evitam confusão.

```csharp Livro.cs
namespace MinhaBiblioteca.Domain; // tudo neste arquivo pertence a este namespace

public class Livro { /* ... */ }
```

```csharp Program.cs
using MinhaBiblioteca.Domain; // "quero usar o que está nesse namespace"

var l = new Livro();
```

Sem o `using`, você teria que escrever o nome completo: `new MinhaBiblioteca.Domain.Livro()`. Por convenção, o namespace segue o nome do projeto e das pastas (`MinhaBiblioteca.Domain.Entidades`).

E quem pode usar cada coisa? Os **modificadores de acesso**:

- `public`: qualquer um, de qualquer projeto que referencie este.
- `internal`: só quem está no **mesmo projeto**. É o padrão de uma classe sem modificador.
- `private`: só a própria classe. É o padrão de um membro sem modificador.
- `protected`: a própria classe e as classes que herdam dela.

:::frontend Pense em import e export
O `using` faz o papel do `import`, mas por namespace, não por caminho de arquivo. `public` é o `export`; `internal` é "exportado só dentro deste pacote do monorepo"; `private` é uma variável que ninguém de fora do módulo enxerga.
:::

## record, enum e interface em 5 minutos

Três tipos que vão aparecer nos próximos dias:

```csharp
// record: uma classe feita para carregar dados, com igualdade por valor
public record LivroResumo(int Id, string Titulo, decimal Preco);

var r1 = new LivroResumo(1, "Iracema", 29.90m);
var r2 = new LivroResumo(1, "Iracema", 29.90m);
Console.WriteLine(r1 == r2); // true: mesmo conteúdo, "iguais"
var r3 = r1 with { Preco = 19.90m }; // uma cópia, mudando só o preço

// enum: um conjunto fechado de opções com nome
public enum Genero
{
    Romance,
    Poesia,
    Tecnico
}
var g = Genero.Poesia;

// interface: um contrato do que uma classe sabe fazer
public interface ICalculadoraDeMulta
{
    decimal Calcular(int diasDeAtraso);
}

public class MultaPadrao : ICalculadoraDeMulta
{
    public decimal Calcular(int diasDeAtraso) => diasDeAtraso * 1.50m;
}
```

- O **record** é declarado numa linha só e já vem com construtor e propriedades. Dois records com o mesmo conteúdo são considerados iguais (duas classes comuns só são "iguais" se forem o mesmo objeto). Vai ser o seu tipo favorito para DTOs (dias 10 e 12): objetos que só transportam dados de um lugar para outro.
- O **enum** dá nomes a um conjunto fixo de opções, em vez de números ou textos soltos. Vai virar coluna no banco no dia 4 (status da ordem de serviço, tipo de combustível).
- A **interface** lista métodos que uma classe promete ter, sem dizer como. `MultaPadrao : ICalculadoraDeMulta` quer dizer "a `MultaPadrao` cumpre esse contrato". É a peça central da Clean Architecture (dias 9 e 10).

O `=> diasDeAtraso * 1.50m` no método é um **corpo de expressão**: um método de uma linha só, que devolve o valor da direita.

:::frontend with e corpo de expressão
O `with` faz o papel do spread (`{ ...r1, preco: 19.90 }`). O corpo de expressão é como uma arrow function sem chaves.
:::

## Formatando dinheiro e datas em português

Um detalhe prático que você vai precisar já nas tarefas de hoje: o C# formata números e datas de acordo com uma **cultura** (idioma e país). Em português do Brasil, o separador de milhar é o ponto e o decimal é a vírgula; em inglês, é o contrário.

```csharp
using System.Globalization;

var ptBR = new CultureInfo("pt-BR");
decimal preco = 1234.5m;

Console.WriteLine(preco.ToString("C", ptBR));          // R$ 1.234,50
Console.WriteLine(preco.ToString("N2", ptBR));         // 1.234,50
Console.WriteLine(DateTime.Now.ToString("dd/MM/yyyy HH:mm", ptBR)); // 29/10/2026 14:05
```

- `"C"` é *currency* (moeda).
- `"N2"` é número com 2 casas.
- O formato de data usa letras: `dd` dia, `MM` mês (maiúsculo!), `yyyy` ano, `HH` hora de 0 a 23, `mm` minutos (minúsculo!). Trocar `MM` por `mm` mostra os minutos no lugar do mês, um bug clássico.

## Resumo do dia

:::resumo
- O .NET compila C# para uma `.dll` e o runtime executa. A CLI `dotnet` cria, compila, roda e instala pacotes.
- **Solution** agrupa **projetos**; cada projeto tem um `.csproj` e pode referenciar outros projetos e pacotes do NuGet.
- Toda variável tem um tipo fixo, conferido pelo compilador. `var` deduz o tipo, mas ele continua fixo.
- **Dinheiro é `decimal`** (com `m` no literal).
- Classes são moldes de objetos, com **propriedades** (`{ get; set; }`); `required`, construtores e `private set` garantem objetos válidos.
- Com Nullable ligado, `string` nunca é nulo e `string?` pode ser. O aviso CS8618 avisa quando a promessa não é cumprida.
- Tipos de valor copiam; tipos de referência compartilham o mesmo objeto.
- **LINQ** faz perguntas a coleções com lambdas, e só executa quando alguém precisa do resultado (execução adiada).
- `Task<T>` é um resultado futuro; `async`/`await` esperam sem travar; métodos assíncronos terminam em `Async`.
- Amanhã: o que é um banco relacional e o primeiro contato com o EF Core.
:::
