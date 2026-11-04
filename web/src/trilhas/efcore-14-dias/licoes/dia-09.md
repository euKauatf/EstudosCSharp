## Por que pensar em arquitetura agora

Olhe para o `Program.cs` da OficinaPro do jeito que ele está hoje. Num mesmo método, provavelmente, você tem:

- `Console.ReadLine()` para pedir a placa
- uma consulta com `db.Veiculos.Include(...)`
- a regra "OS entregue não muda de status"
- a conta do valor total
- `Console.WriteLine` com a formatação em reais
- `db.SaveChanges()`

Funciona. E daqui a dois dias você vai criar uma **API** para a mesma oficina. A regra "OS entregue não muda de status" vai ter que existir lá também. O que você faz? Copia e cola? E quando a regra mudar ("OS cancelada pode ser reaberta em até 24h"), você lembra de mudar nos dois lugares?

O problema não é o tamanho do código. É que coisas que **mudam por motivos diferentes** estão misturadas:

| Coisa | Muda quando... |
|---|---|
| A regra "OS entregue não muda" | o dono da oficina muda o processo |
| O `Console.ReadLine` | a tela muda (console → API → app) |
| O `Include` e o `SaveChanges` | o banco ou o jeito de acessar muda |

Arquitetura de software é, no fundo, decidir **onde cada coisa mora** para que uma mudança de um tipo não obrigue a mexer nas coisas dos outros tipos. A **Clean Architecture** é uma das formas mais usadas de fazer essa separação no mundo .NET, e é muito provável que os projetos .NET que você encontrar num time sigam ela (ou algo muito parecido). Hoje você aprende a ideia; amanhã, as peças que faltam.

:::frontend Você já faz isso no React
Um componente que faz `fetch`, guarda estado, aplica regra de negócio e desenha tudo no mesmo arquivo é o "componente Deus". A saída que você já conhece: a regra vai para uma função pura, o acesso à API vai para um hook ou um serviço (`api/livros.ts`), e o componente só desenha. Clean Architecture é essa mesma ideia, levada a sério e com nome para cada parte.
:::

## As camadas

A Clean Architecture costuma ser desenhada como círculos, um dentro do outro. Do centro para fora:

```text
┌─────────────────────────────────────────────────────┐
│  Apresentação  (Console, API, MVC)                  │
│  ┌───────────────────────────────────────────────┐  │
│  │  Infraestrutura  (EF Core, e-mail, arquivos)  │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │  Aplicação  (casos de uso, interfaces)  │  │  │
│  │  │  ┌───────────────────────────────────┐  │  │  │
│  │  │  │  Domínio  (entidades e regras)    │  │  │  │
│  │  │  └───────────────────────────────────┘  │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

(Em muitos desenhos, Infraestrutura e Apresentação ficam lado a lado, as duas no anel de fora. Para a regra que vem a seguir, dá no mesmo.)

**Domínio** é o coração: as entidades (`Livro`, `Leitor`, `Emprestimo`) e as **regras de negócio** que valem em qualquer situação. "Um leitor pode ter no máximo 3 livros emprestados" é do domínio: vale no balcão, no app e na API. O domínio não sabe que existe banco, tela, HTTP ou EF Core. É C# puro.

**Aplicação** é onde ficam os **casos de uso**: as coisas que o sistema faz, em passos. "Emprestar um livro" = buscar o leitor, buscar o livro, pedir ao domínio para registrar o empréstimo, salvar. A aplicação coordena; quem decide se pode é o domínio. Ela também **declara** do que precisa do mundo de fora ("preciso de alguém que busque leitores"), na forma de interfaces.

**Infraestrutura** é quem **implementa** essas necessidades com tecnologia concreta: o `DbContext`, as configurações, as migrations, os repositórios com EF Core, o envio de e-mail. É onde o projeto Data da OficinaPro vai morar.

**Apresentação** é a porta de entrada: o menu do console hoje, os endpoints da API no dia 11. Ela recebe o pedido do usuário, chama um caso de uso e mostra o resultado. Nada de regra aqui.

## A regra de dependência

Toda a Clean Architecture se apoia numa única regra:

> **As dependências apontam para dentro.**

Uma camada pode conhecer (usar, referenciar) as camadas mais internas, nunca as mais externas:

- O **Domínio** não conhece ninguém.
- A **Aplicação** conhece o Domínio.
- A **Infraestrutura** conhece a Aplicação e o Domínio.
- A **Apresentação** conhece todo mundo (ela é quem monta o sistema).

Por que isso importa? Porque o que está no centro é o que tem mais valor e muda menos: as regras do negócio. Se o domínio dependesse do EF Core, trocar a versão do EF (ou o banco) poderia quebrar as regras. Com a seta apontando para dentro, você pode trocar a tela inteira, ou o banco inteiro, e o domínio nem fica sabendo.

### No .NET, a regra vira referências entre projetos

Aqui está a parte boa: no .NET, você não precisa confiar na disciplina. Cada camada é um **projeto** (`.csproj`), e um projeto só enxerga as classes de outro se tiver uma **referência** para ele. Se o Domínio não referencia a Infraestrutura, é **impossível** usar o `DbContext` dentro de uma entidade: não compila.

```bash
dotnet new classlib -n Biblioteca.Domain
dotnet new classlib -n Biblioteca.Application
dotnet new classlib -n Biblioteca.Infrastructure
dotnet new console  -n Biblioteca.Console

dotnet add Biblioteca.Application    reference Biblioteca.Domain
dotnet add Biblioteca.Infrastructure reference Biblioteca.Application
dotnet add Biblioteca.Console        reference Biblioteca.Application Biblioteca.Infrastructure
```

```text Quem referencia quem
Console ──────────────┬──────────────► Application ──► Domain
                      │                     ▲
                      └──► Infrastructure ──┘
```

Repare em duas coisas. Primeiro: a Infraestrutura aponta para a Aplicação, e **não o contrário**. Segundo: os pacotes do EF Core (`Microsoft.EntityFrameworkCore.SqlServer` e companhia) são instalados **só** na Infraestrutura. O Domínio e a Aplicação não têm nenhum pacote de banco.

:::frontend É a regra de import que o ESLint poderia vigiar
Imagine uma regra "arquivos em `src/domain` não podem importar de `src/api` nem de `src/components`". No front, isso depende de lint e boa vontade. No .NET, as referências entre projetos são a própria regra: o import proibido simplesmente não compila.
:::

## O problema: a aplicação precisa do banco, mas não pode conhecê-lo

Agora o nó que parece sem saída. O caso de uso "emprestar livro" fica na Aplicação e precisa buscar o leitor no banco. Mas a Aplicação **não pode** referenciar a Infraestrutura, onde está o `DbContext`. Como ela busca o leitor?

A resposta é a peça mais importante do dia: a **inversão de dependência**. A Aplicação não diz "quero o `DbContext`". Ela diz "quero **alguém** que saiba buscar leitores", e descreve esse alguém com uma **interface**:

```csharp Biblioteca.Application/Interfaces/ILeitorRepositorio.cs
public interface ILeitorRepositorio
{
    Task<Leitor?> ObterAsync(int id);
    Task SalvarAsync();
}
```

Uma interface é um contrato: uma lista de métodos, sem implementação. O caso de uso usa o contrato:

```csharp Biblioteca.Application/Emprestimos/EmprestimoServico.cs
public class EmprestimoServico
{
    private readonly ILeitorRepositorio _leitores;
    private readonly ILivroRepositorio _livros;

    public EmprestimoServico(ILeitorRepositorio leitores, ILivroRepositorio livros)
    {
        _leitores = leitores;
        _livros = livros;
    }

    public async Task EmprestarAsync(int leitorId, int livroId)
    {
        var leitor = await _leitores.ObterAsync(leitorId)
            ?? throw new RegraDeNegocioException("Leitor não encontrado.");
        var livro = await _livros.ObterAsync(livroId)
            ?? throw new RegraDeNegocioException("Livro não encontrado.");

        leitor.Emprestar(livro); // a regra mora no domínio
        await _leitores.SalvarAsync();
    }
}
```

E a Infraestrutura, que conhece a Aplicação, **implementa** o contrato com EF Core:

```csharp Biblioteca.Infrastructure/Repositorios/LeitorRepositorio.cs
public class LeitorRepositorio : ILeitorRepositorio
{
    private readonly BibliotecaContext _db;

    public LeitorRepositorio(BibliotecaContext db) => _db = db;

    public Task<Leitor?> ObterAsync(int id) =>
        _db.Leitores.Include(l => l.Emprestimos).FirstOrDefaultAsync(l => l.Id == id);

    public Task SalvarAsync() => _db.SaveChangesAsync();
}
```

Releia as setas. O `EmprestimoServico` (Aplicação) depende de `ILeitorRepositorio` (Aplicação). O `LeitorRepositorio` (Infraestrutura) depende de `ILeitorRepositorio` (Aplicação). **Ninguém na Aplicação depende da Infraestrutura.** A seta, que naturalmente iria da aplicação para o banco, foi **invertida**: agora é o banco que se adapta ao que a aplicação pediu.

:::frontend A interface é o tipo da prop
Pense num componente `<ListaLivros buscar={...} />`, em que `buscar` tem o tipo `(id: number) => Promise<Livro>`. O componente não sabe se a função usa `fetch`, `axios` ou um mock de teste: ele só conhece o **tipo**. Quem decide qual função passar é o componente pai. A interface C# é esse tipo; o repositório com EF Core é a função concreta que o "pai" vai entregar.
:::

O sufixo `Repositorio` não é por acaso. **Repository** é um padrão: um objeto que se comporta como uma coleção de entidades em memória ("me dá o leitor 3", "guarda isto") e esconde como elas são realmente buscadas e gravadas. Amanhã você vai ver o padrão com mais calma, inclusive a discussão sobre quando ele vale a pena.

## Quem entrega as implementações: injeção de dependência

Falta um detalhe. O `EmprestimoServico` pede um `ILeitorRepositorio` no construtor. **Quem** cria um `LeitorRepositorio` e entrega para ele?

Do jeito mais simples possível, você mesmo, na apresentação:

```csharp Program.cs (montagem manual)
using var db = new BibliotecaContext();
var servico = new EmprestimoServico(new LeitorRepositorio(db), new LivroRepositorio(db));
await servico.EmprestarAsync(3, 8);
```

Isso já é **injeção de dependência** (DI): as dependências entram pelo construtor em vez de serem criadas lá dentro. O serviço não faz `new LeitorRepositorio()`; ele recebe. Por isso pode receber qualquer coisa que cumpra o contrato, inclusive um repositório falso nos testes de amanhã.

Montar à mão funciona, mas cresce mal: com 20 serviços, cada um com 3 dependências, que por sua vez têm dependências... Para isso existe o **contêiner de DI**: você **registra** uma vez "quando alguém pedir X, entregue Y" e ele monta a árvore inteira sozinho.

```bash
dotnet add Biblioteca.Console package Microsoft.Extensions.DependencyInjection
```

```csharp Program.cs (com contêiner)
using Microsoft.Extensions.DependencyInjection;

var servicos = new ServiceCollection();

servicos.AddDbContext<BibliotecaContext>();
servicos.AddScoped<ILeitorRepositorio, LeitorRepositorio>();
servicos.AddScoped<ILivroRepositorio, LivroRepositorio>();
servicos.AddScoped<EmprestimoServico>();

using var provedor = servicos.BuildServiceProvider();

using (var escopo = provedor.CreateScope())
{
    var servico = escopo.ServiceProvider.GetRequiredService<EmprestimoServico>();
    await servico.EmprestarAsync(3, 8);
}
```

Leia `AddScoped<ILeitorRepositorio, LeitorRepositorio>()` como: "quando alguém pedir um `ILeitorRepositorio`, crie um `LeitorRepositorio`". Na hora do `GetRequiredService<EmprestimoServico>()`, o contêiner olha o construtor do serviço, vê que ele precisa de dois repositórios, vê que cada repositório precisa de um `BibliotecaContext`, cria tudo na ordem certa e entrega o serviço pronto.

:::frontend O contêiner é o Context Provider
No React, um `<ApiProvider value={apiReal}>` no topo da árvore e um `useContext(ApiContext)` lá embaixo: o componente usa a API sem saber de onde ela veio, e nos testes você envolve com um Provider de mentira. O contêiner de DI faz o mesmo papel, com uma diferença: em vez de você chamar `useContext`, ele **lê o construtor** e entrega tudo automaticamente.
:::

### Tempo de vida: Scoped, Transient, Singleton

Cada registro diz também **quanto tempo** a instância vive:

| Registro | Uma instância por... | Uso típico |
|---|---|---|
| `AddTransient` | cada vez que alguém pede | objetos leves, sem estado |
| `AddScoped` | **escopo** (num console, cada `CreateScope`; numa API, cada request) | `DbContext`, repositórios, casos de uso |
| `AddSingleton` | aplicação inteira | configurações, caches |

O `AddDbContext` registra o contexto como **Scoped**. Isso casa com a regra do dia 7 ("um contexto por unidade de trabalho"): cada escopo ganha um contexto novo, e **os dois repositórios do mesmo escopo recebem o mesmo contexto**. É isso que permite que o `SalvarAsync` de um repositório grave as mudanças feitas em entidades que vieram do outro. No console, cada opção do menu deve criar o próprio escopo. No dia 11, a API fará isso sozinha, um escopo por request.

:::atencao Por enquanto, o contexto continua com OnConfiguring
O `AddDbContext<BibliotecaContext>()` sem argumentos funciona porque o contexto ainda tem a connection string no `OnConfiguring` e um construtor sem parâmetros. No dia 11, a connection string vai para o `appsettings.json`, e o contexto passa a recebê-la pelo construtor. Não mude isso hoje, para não quebrar a ferramenta de migrations do dia 8.
:::

## O domínio rico

Até aqui, as entidades da OficinaPro são assim:

```csharp
public class Leitor
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public List<Emprestimo> Emprestimos { get; set; } = [];
}
```

Só propriedades com `get; set;` públicos. Qualquer código, em qualquer lugar, pode fazer `leitor.Emprestimos.Add(...)` sem passar pela regra do limite de 3 livros, ou `leitor.Nome = ""`. As regras ficam espalhadas pelos serviços (e pelos menus), e nada garante que alguém não esqueceu de aplicar. Isso tem nome: **modelo anêmico**. A entidade é só um saco de dados.

O oposto é o **modelo rico**: a entidade **protege** os próprios dados e só permite mudanças pelos métodos que aplicam as regras.

```csharp Biblioteca.Domain/Leitor.cs
public class Leitor
{
    private readonly List<Emprestimo> _emprestimos = [];

    public int Id { get; private set; }
    public string Nome { get; private set; } = string.Empty;
    public IReadOnlyCollection<Emprestimo> Emprestimos => _emprestimos;

    private Leitor() { } // para o EF Core

    public Leitor(string nome)
    {
        AlterarNome(nome);
    }

    public void AlterarNome(string nome)
    {
        if (string.IsNullOrWhiteSpace(nome))
            throw new RegraDeNegocioException("O nome do leitor é obrigatório.");
        Nome = nome.Trim();
    }

    public void Emprestar(Livro livro)
    {
        if (_emprestimos.Count(e => e.Aberto) >= 3)
            throw new RegraDeNegocioException("Limite de 3 livros emprestados.");

        _emprestimos.Add(new Emprestimo(this, livro));
    }
}
```

Vamos por partes, porque cada linha tem um motivo:

- **`private set`**: de fora, dá para ler `leitor.Nome`, mas não para atribuir. A única forma de mudar o nome é `AlterarNome`, que valida.
- **A lista é privada** (`_emprestimos`) e o que fica público é um `IReadOnlyCollection`: de fora, dá para percorrer e contar, mas não para `Add`. Para emprestar, só pelo método `Emprestar`, que aplica as regras.
- **O construtor público exige o que é obrigatório.** Não existe `new Leitor()` sem nome: um leitor inválido não pode nem nascer.
- **O construtor privado sem parâmetros** existe para o EF Core, que precisa criar o objeto ao ler do banco. Ele é privado para ninguém mais usar.

O resultado se chama **invariante**: uma condição que é sempre verdadeira para qualquer `Leitor` que exista na memória (tem nome, tem no máximo 3 empréstimos abertos). Não importa quem chama, de qual tela: a regra está **dentro** da entidade, e não tem como contornar.

:::dica O EF Core se dá bem com isso
O EF consegue gravar propriedades com `private set`, usar construtores privados e, por convenção, encontra o campo `_emprestimos` por trás da navegação `Emprestimos` (o nome precisa ser o da propriedade em camelCase, com `_` na frente). Se um dia ele não encontrar, dá para indicar com `builder.Navigation(l => l.Emprestimos).HasField("_emprestimos")` na configuração.
:::

:::frontend É o reducer
No React, quando o estado tem regras, você para de espalhar `setState` e cria um `useReducer`: o estado só muda por **ações** (`{ type: 'emprestar', livro }`), e o reducer decide se a ação é válida. A entidade rica é o reducer do domínio: os métodos são as ações, e os `private set` impedem o "setState direto".
:::

### Exceções de domínio

Quando uma regra é violada, o domínio lança uma exceção **própria**, não uma genérica:

```csharp Biblioteca.Domain/RegraDeNegocioException.cs
public class RegraDeNegocioException : Exception
{
    public RegraDeNegocioException(string mensagem) : base(mensagem) { }
}
```

Por que uma classe própria? Porque assim a apresentação consegue **distinguir** "o usuário pediu algo que a regra não permite" (mostrar a mensagem, educadamente) de "algo quebrou" (um bug, o banco fora do ar). No console, é um `catch (RegraDeNegocioException ex)` que mostra `ex.Message`. Na API, no dia 12, vai virar uma resposta HTTP 400 ou 422 com a mensagem.

### Até onde ir

Domínio rico não significa transformar tudo em método. Uma propriedade sem regra nenhuma (uma observação livre, por exemplo) pode ficar com `set` público sem culpa. O critério é: **existe uma regra que precisa ser sempre verdadeira?** Então ela mora na entidade, e a propriedade fica protegida.

## Onde fica cada coisa

| O quê | Camada | Projeto |
|---|---|---|
| Entidades, enums, regras, `RegraDeNegocioException` | Domínio | `.Domain` |
| Interfaces de repositório, casos de uso (serviços), DTOs (amanhã) | Aplicação | `.Application` |
| `DbContext`, configurações, migrations, repositórios com EF | Infraestrutura | `.Infrastructure` (ou o seu `.Data`) |
| Menus do console, registro no contêiner de DI | Apresentação | `.Console` (e `.Api` no dia 11) |

Uma pergunta para fazer sempre que for escrever algo novo: **"se eu trocasse o console por uma API, isto aqui teria que ser reescrito?"** Se sim, é apresentação. **"Se eu trocasse o SQL Server por outro banco?"** Se sim, é infraestrutura. Se não muda com nenhuma das duas, é aplicação ou domínio.

:::atencao Clean Architecture é uma ferramenta, não um objetivo
Para um CRUD de três tabelas, quatro projetos e interfaces para tudo podem ser exagero, e você vai ouvir essa crítica. A separação compensa quando o sistema tem regras de verdade, várias portas de entrada (console, API, tarefas agendadas) e vai viver muitos anos. A OficinaPro está virando exatamente isso. E, mais importante para você agora: é o formato que os projetos .NET corporativos costumam ter, então entender as camadas é entender onde procurar cada coisa quando você abrir o código de um projeto real.
:::

## Resumo do dia

:::resumo
- Separar o que muda por motivos diferentes: **regra**, **tela**, **banco**.
- Camadas: **Domínio** (entidades e regras), **Aplicação** (casos de uso e interfaces), **Infraestrutura** (EF Core e afins), **Apresentação** (console, API).
- **Regra de dependência**: as setas apontam para dentro. No .NET, ela é garantida pelas referências entre projetos.
- **Inversão de dependência**: a Aplicação declara uma interface; a Infraestrutura implementa.
- **Injeção de dependência**: as dependências chegam pelo construtor. O **contêiner** monta a árvore a partir dos registros.
- Tempo de vida: Transient, **Scoped** (o do `DbContext`), Singleton. No console, um escopo por operação.
- **Domínio rico**: `private set`, coleções somente leitura, construtores que exigem o obrigatório e métodos que aplicam as regras. Invariantes sempre verdadeiras.
- Regras violadas lançam uma **exceção de domínio** própria.
- Amanhã: casos de uso de verdade, DTOs, Unit of Work e os primeiros **testes automatizados**.
:::
