## Onde paramos

Ontem a Biblioteca ganhou camadas: o `Leitor` protege a regra do limite de empréstimos, o `EmprestimoServico` coordena o caso de uso, as interfaces de repositório separam a Aplicação do EF Core, e o contêiner de DI monta tudo. Funciona, mas ficaram três pontas soltas que você talvez tenha notado ao fazer as tarefas:

1. **Quem salva?** O `ILeitorRepositorio` tem um `SalvarAsync`. E se o caso de uso alterar um leitor e um livro? Chama o `SalvarAsync` de qual repositório? Dos dois?
2. **O que entra e o que sai de um caso de uso?** Ontem entraram ids soltos e não saiu nada. Na API, a tela vai querer de volta o número do empréstimo, a data de devolução prevista...
3. **Como saber que as regras funcionam** sem abrir o console e testar tudo à mão, toda vez que você mexe em algo?

Hoje cada uma ganha uma resposta: **Unit of Work**, **DTOs** e **testes automatizados**.

## Unit of Work: quem salva

Lembre do dia 9: os dois repositórios do mesmo escopo recebem **o mesmo** `DbContext`. Então `_leitores.SalvarAsync()` e `_livros.SalvarAsync()` chamam o mesmo `SaveChangesAsync` do mesmo contexto: qualquer um dos dois grava **tudo** o que foi alterado. Funciona, mas o código mente: parece que cada repositório salva só o que é dele.

O padrão **Unit of Work** (unidade de trabalho) deixa isso explícito. Uma unidade de trabalho é o conjunto de mudanças de uma operação, que deve ser gravado junto, numa transação. Em vez de cada repositório salvar, existe **um** objeto responsável por confirmar a unidade inteira:

```csharp Biblioteca.Application/Interfaces/IUnidadeDeTrabalho.cs
public interface IUnidadeDeTrabalho
{
    Task<int> SalvarAsync();
}
```

```csharp Biblioteca.Infrastructure/UnidadeDeTrabalho.cs
public class UnidadeDeTrabalho : IUnidadeDeTrabalho
{
    private readonly BibliotecaContext _db;

    public UnidadeDeTrabalho(BibliotecaContext db) => _db = db;

    public Task<int> SalvarAsync() => _db.SaveChangesAsync();
}
```

Os repositórios perdem o `SalvarAsync`: eles só buscam e adicionam. O caso de uso decide **quando** a unidade termina:

```csharp
public async Task EmprestarAsync(int leitorId, int livroId)
{
    var leitor = await _leitores.ObterAsync(leitorId) ?? throw ...;
    var livro = await _livros.ObterAsync(livroId) ?? throw ...;

    leitor.Emprestar(livro);
    livro.RegistrarSaida();           // o livro também muda (estoque)

    await _unidade.SalvarAsync();     // uma transação para as duas mudanças
}
```

E o registro no contêiner, também Scoped (para receber o mesmo contexto dos repositórios):

```csharp
servicos.AddScoped<IUnidadeDeTrabalho, UnidadeDeTrabalho>();
```

:::frontend É o "salvar formulário", não o "salvar campo"
Num formulário de várias etapas, você não manda um POST a cada campo preenchido: junta tudo e envia uma vez no final. Os repositórios preenchem os campos; a unidade de trabalho é o botão "Enviar".
:::

### A discussão honesta: o DbContext já é isso

Você vai ler (e ouvir de colegas) uma crítica que tem fundamento: **o `DbContext` já é um Unit of Work, e cada `DbSet` já é um repositório**. O `SaveChanges` confirma a unidade inteira; o `DbSet` busca e adiciona entidades como uma coleção. Criar interfaces por cima disso é, em parte, embrulhar algo que já existe.

Existem duas escolas, e as duas são usadas em projetos sérios:

| Abordagem | Como | A favor | Contra |
|---|---|---|---|
| **Repositórios + UoW** (a de hoje) | interfaces na Aplicação, EF só na Infraestrutura | Aplicação totalmente livre do EF; fácil de testar com fakes | mais código; consultas novas exigem métodos novos no repositório |
| **Contexto exposto por interface** | `IBibliotecaContext` com os `DbSet` na Aplicação | menos código; todo o poder do LINQ no caso de uso | a Aplicação passa a depender do pacote do EF Core |

Para a OficinaPro, vamos com a primeira: é a mais comum em projetos corporativos e deixa a regra de dependência impecável. Mas, ao encontrar a segunda num projeto real, saiba que não é um erro: é uma troca consciente.

:::atencao Fuja do repositório genérico "faz-tudo"
É comum ver um `IRepositorio<T>` com `ObterTodos`, `ObterPorId`, `Adicionar`, `Atualizar`, `Remover` para todas as entidades. Parece economia, mas tende a duas coisas ruins: `ObterTodos()` trazendo tabelas inteiras para filtrar em memória (o erro do dia 5) e métodos que não fazem sentido para o negócio (`Remover` uma OS, que nunca deveria ser apagada). Prefira repositórios **específicos**, com os métodos que os casos de uso realmente precisam: `ObterComItensAsync`, `ExistePlacaAsync`.
:::

## DTOs: o que entra e o que sai

Um caso de uso é uma fronteira. Do lado de fora está a apresentação (console hoje, API amanhã); do lado de dentro, o domínio. O que atravessa essa fronteira não deve ser a entidade, e sim um **DTO** (Data Transfer Object): um objeto simples, só com dados, feito sob medida para aquela conversa.

Você viu DTOs de leitura no dia 5, ao projetar com `Select`. Agora eles ganham um papel formal: **entrada** e **saída** dos casos de uso.

```csharp Biblioteca.Application/Emprestimos/Dtos.cs
public record EmprestarLivroDados(int LeitorId, int LivroId);

public record EmprestimoCriado(int EmprestimoId, string Livro, DateOnly DevolverAte);
```

`record` é a forma mais curta de declarar uma classe só de dados no C#: numa linha, você ganha construtor, propriedades somente leitura (`init`) e comparação por valor. É exatamente o que um DTO precisa.

```csharp
public async Task<EmprestimoCriado> EmprestarAsync(EmprestarLivroDados dados)
{
    var leitor = await _leitores.ObterAsync(dados.LeitorId) ?? throw ...;
    var livro = await _livros.ObterAsync(dados.LivroId) ?? throw ...;

    var emprestimo = leitor.Emprestar(livro); // o método agora devolve o empréstimo criado
    await _unidade.SalvarAsync();             // depois daqui, emprestimo.Id existe

    return new EmprestimoCriado(emprestimo.Id, livro.Titulo, emprestimo.DevolverAte);
}
```

Por que não devolver a entidade `Emprestimo` direto?

- **Ela expõe demais.** A entidade tem navegações (`Leitor`, `Livro`, e o leitor tem `Emprestimos`...). Na API, transformar isso em JSON pode gerar ciclos infinitos ou vazar dados que a tela não deveria ver.
- **Ela amarra a tela ao banco.** Renomear uma propriedade da entidade mudaria o JSON da API e quebraria todo programa que consome a API. Com DTO, a entidade evolui por dentro e o contrato com a tela fica estável.
- **Ela carrega comportamento.** A apresentação poderia chamar `emprestimo.Devolver()` sem passar por caso de uso nenhum, e sem ninguém salvar.

:::frontend É o tipo da resposta da API
No front, você declara `type EmprestimoCriado = { emprestimoId: number; livro: string; devolverAte: string }` e não se importa com as tabelas do backend. O DTO é esse mesmo tipo, visto do lado de lá. A partir do dia 11, os seus records vão virar literalmente o JSON que o React recebe.
:::

### Mapeamento: da entidade para o DTO

Transformar entidade em DTO se chama **mapeamento**. O jeito mais simples, e o que recomendo, é escrever à mão, num método de extensão:

```csharp Biblioteca.Application/Livros/LivroMapeamento.cs
public static class LivroMapeamento
{
    public static LivroResumo ParaResumo(this Livro livro) =>
        new(livro.Id, livro.Titulo, livro.Autor?.Nome ?? "", livro.Preco);
}

// uso
var resumo = livro.ParaResumo();
```

Existem bibliotecas que fazem o mapeamento automaticamente por nome de propriedade (AutoMapper, Mapster). Você vai encontrá-las em projetos existentes. O problema delas é esconder erros: uma propriedade renomeada deixa de ser mapeada **em silêncio**, e você só descobre na tela. O mapeamento manual quebra na compilação. (O AutoMapper também passou a exigir licença comercial em 2025, o que fez muitos projetos voltarem ao manual.)

### Leitura não precisa de entidade

Uma ideia importante, que junta os dias 5 e 6 com a arquitetura de hoje: **casos de uso que só leem** (listagens, relatórios, a ficha de uma OS) não precisam carregar entidades ricas. Não há regra para proteger numa leitura. Carregar a entidade inteira, com o rastreamento, só para transformá-la em DTO é trabalho dobrado.

Por isso é comum separar o lado da leitura num serviço de **consultas** que devolve DTOs direto, com projeção:

```csharp Biblioteca.Application/Interfaces/ILivroConsultas.cs
public interface ILivroConsultas
{
    Task<IReadOnlyList<LivroResumo>> MaisEmprestadosAsync(int quantidade);
}
```

```csharp Biblioteca.Infrastructure/Consultas/LivroConsultas.cs
public class LivroConsultas : ILivroConsultas
{
    private readonly BibliotecaContext _db;
    public LivroConsultas(BibliotecaContext db) => _db = db;

    public async Task<IReadOnlyList<LivroResumo>> MaisEmprestadosAsync(int quantidade) =>
        await _db.Livros
            .OrderByDescending(l => l.Emprestimos.Count)
            .Take(quantidade)
            .Select(l => new LivroResumo(l.Id, l.Titulo, l.Autor!.Nome, l.Preco))
            .ToListAsync();
}
```

Uma consulta, só as colunas necessárias, nenhum rastreamento (projeções para DTO não são rastreadas). Essa separação entre "escrever através do domínio" e "ler direto para DTOs" é a versão leve de um padrão chamado **CQRS** (separar comandos de consultas). Você não precisa de mais nada além disso por enquanto.

## Organizando a Aplicação por funcionalidade

Com casos de uso, DTOs, mapeamentos e consultas, a Aplicação cresce. Duas formas de organizar as pastas:

```text Por tipo técnico (evite)
Application/
  Servicos/      EmprestimoServico.cs, LivroServico.cs, ...
  Dtos/          EmprestarLivroDados.cs, LivroResumo.cs, ...
  Interfaces/    ...
```

```text Por funcionalidade (prefira)
Application/
  Emprestimos/   EmprestimoServico.cs, Dtos.cs
  Livros/        LivroConsultas (interface), LivroResumo.cs, LivroMapeamento.cs
  Comum/         IUnidadeDeTrabalho.cs
```

Na segunda, tudo o que você precisa para mexer em "empréstimos" está numa pasta só. É a mesma lógica de uma loja que organiza os produtos por seção (tudo de cozinha junto) em vez de por material (tudo que é de plástico junto).

## Testes automatizados

Até hoje, a forma de saber se a regra "no máximo 3 livros" funciona era: rodar o console, emprestar três livros, tentar o quarto, olhar a mensagem. Toda vez que você mexer no `Leitor`, teria que repetir. Com 30 regras, ninguém repete.

Um **teste automatizado** é um método que monta uma situação, executa o código e **confere** o resultado. Você roda centenas deles com um comando, em segundos. E aqui a arquitetura de ontem começa a pagar: como o domínio não depende de banco nem de tela, testá-lo é trivial.

:::frontend É o Vitest/Jest
`describe`, `it`, `expect(x).toBe(y)`. No C#, o framework mais usado é o **xUnit**: uma classe faz o papel do `describe`, cada método com `[Fact]` é um `it`, e `Assert.Equal(esperado, atual)` é o `expect`. A ideia é idêntica.
:::

### Criando o projeto de testes

```bash
dotnet new xunit -n Biblioteca.Tests
dotnet add Biblioteca.Tests reference Biblioteca.Domain Biblioteca.Application
dotnet sln add Biblioteca.Tests
dotnet test
```

O `dotnet test` compila, encontra os testes e mostra quantos passaram. O template já vem com um teste vazio, que passa.

### Testando o domínio

Todo teste segue o mesmo roteiro de três partes, conhecido como **AAA**:

- **Arrange** (preparar): montar a situação
- **Act** (agir): executar o que está sendo testado
- **Assert** (conferir): verificar o resultado

```csharp Biblioteca.Tests/LeitorTests.cs
public class LeitorTests
{
    private static Livro NovoLivro(string titulo) => new(titulo, preco: 30m);

    [Fact]
    public void Emprestar_com_menos_de_3_livros_registra_o_emprestimo()
    {
        // Arrange
        var leitor = new Leitor("Ana");

        // Act
        leitor.Emprestar(NovoLivro("Iracema"));

        // Assert
        Assert.Single(leitor.Emprestimos);
    }

    [Fact]
    public void Emprestar_o_quarto_livro_lanca_regra_de_negocio()
    {
        var leitor = new Leitor("Ana");
        leitor.Emprestar(NovoLivro("A"));
        leitor.Emprestar(NovoLivro("B"));
        leitor.Emprestar(NovoLivro("C"));

        var erro = Assert.Throws<RegraDeNegocioException>(() => leitor.Emprestar(NovoLivro("D")));

        Assert.Contains("Limite", erro.Message);
        Assert.Equal(3, leitor.Emprestimos.Count);
    }
}
```

Leia os nomes dos métodos: eles descrevem o comportamento esperado, numa frase. Quando um teste falha, o nome já diz o que quebrou. (Underscores em nomes de método são estranhos no C# de produção, mas comuns e aceitos em testes, justamente por legibilidade.)

`Assert.Throws<T>` executa o código e **passa** se a exceção do tipo `T` for lançada, devolvendo-a para você conferir a mensagem. Se nada for lançado, o teste falha.

Para testar o mesmo comportamento com vários valores, existe o `[Theory]`:

```csharp
[Theory]
[InlineData("")]
[InlineData("   ")]
[InlineData(null)]
public void Leitor_sem_nome_nao_pode_existir(string? nome)
{
    Assert.Throws<RegraDeNegocioException>(() => new Leitor(nome!));
}
```

Um método, três testes: cada `InlineData` vira uma execução com aquele valor.

### Testando o caso de uso com fakes

O caso de uso depende de repositórios e da unidade de trabalho. No teste, você não quer um banco: quer controlar o que os repositórios devolvem e verificar se o caso de uso salvou. Como ele depende de **interfaces**, basta entregar implementações falsas (**fakes**), escritas no próprio projeto de testes:

```csharp Biblioteca.Tests/Fakes.cs
public class LeitorRepositorioFalso : ILeitorRepositorio
{
    public Leitor? Leitor { get; set; }
    public Task<Leitor?> ObterAsync(int id) => Task.FromResult(Leitor);
}

public class LivroRepositorioFalso : ILivroRepositorio
{
    public Livro? Livro { get; set; }
    public Task<Livro?> ObterAsync(int id) => Task.FromResult(Livro);
}

public class UnidadeDeTrabalhoFalsa : IUnidadeDeTrabalho
{
    public int VezesQueSalvou { get; private set; }

    public Task<int> SalvarAsync()
    {
        VezesQueSalvou++;
        return Task.FromResult(1);
    }
}
```

```csharp Biblioteca.Tests/EmprestimoServicoTests.cs
public class EmprestimoServicoTests
{
    [Fact]
    public async Task Leitor_inexistente_nao_salva_nada()
    {
        var leitores = new LeitorRepositorioFalso { Leitor = null };
        var livros = new LivroRepositorioFalso { Livro = new Livro("Iracema", 30m) };
        var unidade = new UnidadeDeTrabalhoFalsa();
        var servico = new EmprestimoServico(leitores, livros, unidade);

        await Assert.ThrowsAsync<RegraDeNegocioException>(
            () => servico.EmprestarAsync(new EmprestarLivroDados(99, 1)));

        Assert.Equal(0, unidade.VezesQueSalvou);
    }
}
```

Repare no que esse teste verifica: não só que deu erro, mas que **nada foi salvo**. É o tipo de coisa que, testando à mão pelo console, você nunca conferiria. E repare que o teste é `async Task`, com `Assert.ThrowsAsync` e `await`, porque o caso de uso é assíncrono.

:::dica Bibliotecas de mocks
Escrever fakes à mão é ótimo para aprender e para poucas interfaces. Em projetos maiores, você vai encontrar bibliotecas que criam os falsos em tempo de execução, como **NSubstitute** e **Moq**: `var repo = Substitute.For<ILeitorRepositorio>();`. Mesma ideia, menos código. Se encontrar uma delas num projeto, agora você sabe o que ela está fazendo.
:::

### E a Infraestrutura?

Testar os repositórios é testar consultas EF de verdade, e isso exige um banco. As opções vão de um SQLite em memória (rápido, mas com diferenças em relação ao SQL Server) até um SQL Server real criado para os testes (fiel, mas mais lento). O provedor `InMemory` do EF Core existe, mas a própria documentação desaconselha usá-lo para testes, porque ele não se comporta como um banco relacional. Para a OficinaPro, vamos concentrar os testes no domínio e nos casos de uso, que é onde moram as regras.

## O que testar primeiro

Não dá para testar tudo, e nem vale a pena. Uma prioridade razoável:

1. **Regras do domínio**: cada invariante, cada transição permitida e proibida. São baratas de testar e são o que mais custa quando quebra.
2. **Caminhos de erro dos casos de uso**: o que acontece quando algo não existe, quando uma regra é violada (e se nada foi salvo).
3. **O caminho feliz** de cada caso de uso.

Getters, DTOs e mapeamentos triviais raramente merecem teste próprio.

## Resumo do dia

:::resumo
- **Unit of Work**: um único `SalvarAsync` para a operação inteira; repositórios só buscam e adicionam.
- O `DbContext` já é UoW e repositório. Embrulhá-lo é uma escolha (Aplicação livre do EF, testes fáceis), não uma obrigação. Evite o repositório genérico faz-tudo.
- **DTOs** (`record`) são o que entra e sai dos casos de uso. Entidades não atravessam a fronteira.
- **Mapeamento manual** com métodos de extensão: quebra na compilação, não na tela.
- **Leitura direto para DTO** com projeção, sem entidade rica: CQRS na versão leve.
- Aplicação organizada **por funcionalidade**.
- **xUnit**: `[Fact]`, `[Theory]` + `[InlineData]`, `Assert`, roteiro **AAA**. `dotnet test` roda tudo.
- Domínio testa-se sem nada; casos de uso, com **fakes** das interfaces.
- Amanhã: a OficinaPro ganha uma **Web API**.
:::
