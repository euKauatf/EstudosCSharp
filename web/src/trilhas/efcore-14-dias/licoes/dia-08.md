## O problema do EnsureCreated

Desde o dia 2, a OficinaPro começa assim:

```csharp
db.Database.EnsureDeleted();
db.Database.EnsureCreated();
```

Apaga o banco e cria de novo, a partir do modelo, toda vez que o programa roda. Para aprender, é perfeito: mudou uma entidade, rodou, o banco já está igual. Mas pense no que aconteceria na oficina de verdade. Seis meses de ordens de serviço no banco, você acrescenta um campo "km do veículo" e roda o programa. Tudo apagado.

E se você tirar o `EnsureDeleted` e deixar só o `EnsureCreated`? Pior ainda, de um jeito silencioso: o `EnsureCreated` só faz alguma coisa se o banco **não existir**. Se existir, ele não olha para dentro. A coluna nova simplesmente não é criada, e o programa quebra na primeira consulta com "Invalid column name 'Km'".

O que falta é um jeito de dizer ao banco: "desde a última vez, mudou isto, aplique só isto, sem perder nada". É exatamente o que as **migrations** fazem.

## A ideia: um histórico de mudanças do banco

Uma migration é um arquivo C# que descreve **uma mudança** no esquema do banco: criar uma tabela, adicionar uma coluna, criar um índice. Cada migration tem duas metades:

- `Up`: como aplicar a mudança (criar a coluna)
- `Down`: como desfazer (apagar a coluna)

As migrations ficam numa pasta do projeto, em ordem, e vão para o git junto com o código. O banco, por sua vez, ganha uma tabelinha chamada `__EFMigrationsHistory` que registra **quais migrations já foram aplicadas nele**. Na hora de atualizar, o EF compara a lista de arquivos com a tabela e aplica só as que faltam.

:::frontend É o git do banco
Cada migration é um commit, com o diff (`Up`) e o revert (`Down`). A `__EFMigrationsHistory` é o "até onde este banco já fez pull". Se você já usou o **Prisma**, o `prisma migrate dev` faz o mesmo papel, com a pasta `prisma/migrations`. A diferença é que, no EF, as migrations são C#, não SQL puro.
:::

O grande ganho: o mesmo histórico serve para o seu banco local, para o do colega que clonou o repositório e para o banco de produção. Cada um está num ponto diferente da história, e cada um recebe só o que falta.

## Preparando o terreno

Migrations são criadas por uma ferramenta de linha de comando, o **dotnet-ef**. Ela é instalada uma vez na máquina:

```bash
dotnet tool install --global dotnet-ef --version 10.*
dotnet ef --version
```

:::atencao A versão da ferramenta acompanha a do EF
O projeto usa EF Core 10, então a ferramenta deve ser a 10. O curso usa a 9, com EF Core 9. Se um dia você atualizar o EF e esquecer da ferramenta, use `dotnet tool update --global dotnet-ef`.
:::

Além da ferramenta, o projeto que **executa** (no nosso caso, o Console) precisa do pacote `Microsoft.EntityFrameworkCore.Design`. Ele contém o código que a ferramenta usa para ler o seu modelo e gerar os arquivos:

```bash
dotnet add OficinaPro.Console package Microsoft.EntityFrameworkCore.Design --version 10.*
```

### Dois projetos: -p e -s

A estrutura do curso tem o `DbContext` num projeto (Data) e o programa em outro (Console). A ferramenta precisa saber dos dois:

- `-p` (`--project`): onde está o `DbContext` e onde as migrations serão **criadas**. É o Data.
- `-s` (`--startup-project`): o projeto que a ferramenta **compila e executa** para obter o contexto (é ele que tem o pacote Design e, mais tarde, o appsettings). É o Console.

Antes de criar qualquer migration, um teste para ver se a ferramenta encontra o contexto:

```bash
dotnet ef dbcontext info -p OficinaPro.Data -s OficinaPro.Console
```

Se aparecer o nome do provedor, do banco e do contexto, está tudo certo. Se der erro dizendo que não consegue criar o contexto, é porque ele precisa de algo que só existe quando o programa roda de verdade. Com a connection string no `OnConfiguring`, como fizemos até aqui, a ferramenta consegue criá-lo sozinha.

:::dica Rode da pasta da solução
Os caminhos de `-p` e `-s` são relativos à pasta em que você está. Rodando da pasta que tem o `.sln`, eles ficam curtos e iguais em todos os comandos. Vale guardar os comandos num arquivo de anotações para copiar e colar.
:::

## A primeira migration

Com o modelo pronto, o comando que cria uma migration é `migrations add` seguido de um nome que descreva a mudança:

```bash
dotnet ef migrations add Inicial -p Biblioteca.Data -s Biblioteca.Console
```

A ferramenta compila, lê o modelo e cria uma pasta `Migrations` no projeto Data com três arquivos:

| Arquivo | Para que serve |
|---|---|
| `20261101120000_Inicial.cs` | a migration em si, com `Up` e `Down` |
| `20261101120000_Inicial.Designer.cs` | metadados; não mexa |
| `BibliotecaContextModelSnapshot.cs` | a **foto** do modelo inteiro depois desta migration |

O número na frente é a data e a hora em que foi criada: é o que garante a ordem. Abra o arquivo principal e **leia**:

```csharp 20261101120000_Inicial.cs
public partial class Inicial : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Autores",
            columns: table => new
            {
                Id = table.Column<int>(type: "int", nullable: false)
                    .Annotation("SqlServer:Identity", "1, 1"),
                Nome = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Autores", x => x.Id);
            });

        // ... Livros, com a FK para Autores, e os índices
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "Livros");
        migrationBuilder.DropTable(name: "Autores");
    }
}
```

Repare: é C#, mas é quase uma tradução direta do `CREATE TABLE`. Cada `Annotation`, `maxLength` e `nullable` veio das suas configurações (Data Annotations e Fluent API) dos dias 3 e 4. E o `Down` apaga na ordem inversa, porque `Livros` depende de `Autores`.

**Ler a migration gerada é obrigatório**, não opcional. É a sua chance de ver, antes de tocar no banco, se o EF entendeu o que você quis dizer.

## Aplicando no banco

Criar a migration não muda o banco. Para aplicar:

```bash
dotnet ef database update -p Biblioteca.Data -s Biblioteca.Console
```

O EF conecta, cria o banco se não existir, cria a `__EFMigrationsHistory`, roda o `Up` de cada migration pendente e anota cada uma na tabela. Tudo dentro de transação, migration por migration.

Para ver a situação:

```bash
dotnet ef migrations list -p Biblioteca.Data -s Biblioteca.Console
```

```text Saída
20261101120000_Inicial
20261103090000_AdicionaEmailLeitor (Pending)
```

O `(Pending)` indica que a migration existe no projeto mas ainda não foi aplicada neste banco.

:::atencao Banco criado com EnsureCreated não aceita migrations
Um banco criado pelo `EnsureCreated` tem as tabelas, mas não tem a `__EFMigrationsHistory`. Para o EF, nenhuma migration foi aplicada, então ele tenta rodar a `Inicial`, que tenta criar a tabela `Autores`, que já existe: "There is already an object named 'Autores' in the database". No ambiente de desenvolvimento, a saída é apagar o banco e deixar as migrations criarem do zero. E apagar as chamadas a `EnsureDeleted`/`EnsureCreated` do código: as duas abordagens não convivem.
:::

## O ciclo de cada mudança

A partir daqui, toda alteração no modelo segue o mesmo ciclo de quatro passos:

1. **Alterar o modelo** (a entidade, a configuração)
2. **Criar a migration**: `migrations add NomeDescritivo`
3. **Revisar** o arquivo gerado
4. **Aplicar**: `database update`

Exemplo: o leitor ganha um e-mail.

```csharp Leitor.cs
public string Email { get; set; } = string.Empty;
```

```bash
dotnet ef migrations add AdicionaEmailLeitor -p Biblioteca.Data -s Biblioteca.Console
```

```csharp Gerado
migrationBuilder.AddColumn<string>(
    name: "Email",
    table: "Leitores",
    type: "nvarchar(150)",
    maxLength: 150,
    nullable: false,
    defaultValue: "");
```

Repare no `defaultValue: ""`. A coluna é obrigatória (`nullable: false`), mas a tabela já tem leitores. O que colocar neles? O EF escolhe o valor padrão do tipo, uma string vazia. É uma decisão que **você** deveria tomar, e é para isso que existe o passo 3: revisar e, se preciso, corrigir (veremos como em instantes).

:::dica Nomes de migration contam uma história
`AdicionaEmailLeitor`, `CriaTabelaEmprestimos`, `IndiceUnicoIsbn`. Daqui a seis meses, `dotnet ef migrations list` vai ser o diário do banco. Evite `Teste`, `Ajuste2` e `MigracaoNova`.
:::

## O snapshot: a memória da ferramenta

Como o EF sabe que, desta vez, só o e-mail é novo? Ele **não** olha o banco. Ele compara o modelo atual com o **snapshot**, aquele terceiro arquivo, que é a foto do modelo no fim da última migration. A diferença entre os dois vira a nova migration, e o snapshot é atualizado.

Consequências:

- **Nunca edite o snapshot à mão.** Se ele ficar errado, as próximas migrations vão sair erradas.
- **O banco pode estar diferente do snapshot** (alguém mexeu direto no SSMS). O EF não percebe. Mudanças no esquema passam sempre pelas migrations.
- **Em equipe**, duas pessoas criando migrations ao mesmo tempo geram conflito no snapshot, no git. A saída usual: quem chegou depois remove a própria migration, atualiza o código e cria de novo.

## Voltando atrás

Errou na migration e **ainda não aplicou**? Remova:

```bash
dotnet ef migrations remove -p Biblioteca.Data -s Biblioteca.Console
```

Ela apaga a última migration e restaura o snapshot anterior. Corrija o modelo e crie de novo.

**Já aplicou?** Primeiro volte o banco para a migration anterior (o EF roda o `Down`), depois remova:

```bash
dotnet ef database update Inicial -p Biblioteca.Data -s Biblioteca.Console
dotnet ef migrations remove -p Biblioteca.Data -s Biblioteca.Console
```

`database update 0` volta tudo, até o banco vazio (sem nenhuma tabela das migrations).

:::atencao Migration que já foi para outro lugar não se remove
Se a migration já foi para o git e outra pessoa (ou a produção) aplicou, removê-la cria uma história diferente em cada banco. Nesse caso, a correção é **outra migration** que desfaz ou ajusta. Mesma regra do git: não reescreva histórico que já foi publicado.
:::

## Cuidado com renomeações

Você decide trocar `Leitor.Nome` por `Leitor.NomeCompleto` e cria uma migration. Leia o que sai:

```csharp Gerado
migrationBuilder.DropColumn(name: "Nome", table: "Leitores");

migrationBuilder.AddColumn<string>(
    name: "NomeCompleto", table: "Leitores",
    type: "nvarchar(100)", nullable: false, defaultValue: "");
```

Apagar a coluna e criar outra vazia. **Todos os nomes perdidos.** O EF não tem como saber se você renomeou ou se removeu uma propriedade e criou outra; ele só vê que uma sumiu e outra apareceu. Ao criar a migration, ele avisa:

```text
An operation was scaffolded that may result in the loss of data. Please review the migration for accuracy.
```

Esse aviso é um alarme: **pare e leia**. A correção é editar a migration e trocar as duas operações por uma:

```csharp Corrigido
migrationBuilder.RenameColumn(name: "Nome", table: "Leitores", newName: "NomeCompleto");
```

E o `Down`, ao contrário. Editar o arquivo da migration (não o snapshot) é normal e esperado: ele é código seu, gerado como ponto de partida.

## SQL à mão dentro de uma migration

Às vezes a mudança de esquema precisa vir junto com uma mudança nos **dados**. Voltando ao e-mail: todos os leitores antigos ganharam `""`. Se depois você quiser um índice único no e-mail, vai falhar, porque há vários vazios. A solução é preencher os existentes na mesma migration:

```csharp
protected override void Up(MigrationBuilder migrationBuilder)
{
    migrationBuilder.AddColumn<string>(
        name: "Email", table: "Leitores", type: "nvarchar(150)",
        maxLength: 150, nullable: false, defaultValue: "");

    // dados: um e-mail provisório e único para quem já existia
    migrationBuilder.Sql(
        "UPDATE Leitores SET Email = CONCAT('leitor', Id, '@biblioteca.local') WHERE Email = ''");

    migrationBuilder.CreateIndex(
        name: "IX_Leitores_Email", table: "Leitores", column: "Email", unique: true);
}
```

`migrationBuilder.Sql` roda qualquer SQL, na ordem em que aparece. Você também pode criar uma migration **vazia** (sem mudar o modelo, o `migrations add` gera `Up` e `Down` vazios) só para colocar SQL: é assim que, no dia 14, vamos criar uma view e uma stored procedure. Em todos os casos, escreva também o `Down`.

## Seed com migrations

O `HasData` do dia 3 continua funcionando: os dados do seed viram `InsertData` dentro da migration, e mudanças no seed viram `UpdateData`/`DeleteData` na migration seguinte. É por isso que o seed precisa de chaves fixas: o EF compara o seed atual com o do snapshot pela chave.

:::atencao Seed com DateTime.Now
Se o seed usar `DateTime.Now` (ou `Guid.NewGuid()`), o valor muda a cada execução, e o EF acha que o seed mudou toda vez. Desde o EF Core 9, isso vira erro ao aplicar: "The model for context has pending changes". Por isso o seed da OficinaPro foi pedido com **datas fixas**. A mesma mensagem aparece quando você muda o modelo e esquece de criar a migration.
:::

:::dica UseSeeding (EF Core 9+)
Para dados que não fazem sentido como `HasData` (gerados, dependentes de lógica, volumosos), o EF Core 9 trouxe `UseSeeding`/`UseAsyncSeeding` no `OnConfiguring`: um método seu, que roda depois do `EnsureCreated` ou do `Migrate`. Não vamos precisar dele na OficinaPro, mas é bom saber que existe.
:::

## Organizando as configurações

Com dez entidades, o `OnModelCreating` vira uma parede de Fluent API. O curso (e praticamente todo projeto real) separa uma classe de configuração por entidade:

```csharp Configuracoes/LivroConfiguration.cs
public class LivroConfiguration : IEntityTypeConfiguration<Livro>
{
    public void Configure(EntityTypeBuilder<Livro> builder)
    {
        builder.ToTable("Livros");
        builder.Property(l => l.Titulo).HasMaxLength(200).IsRequired();
        builder.Property(l => l.Preco).HasPrecision(10, 2);
        builder.HasIndex(l => l.Isbn).IsUnique();
    }
}
```

É o mesmo código que estava no `OnModelCreating`, só que o `modelBuilder.Entity<Livro>()` virou o parâmetro `builder`. E o contexto passa a ter uma linha só:

```csharp BibliotecaContext.cs
protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    modelBuilder.ApplyConfigurationsFromAssembly(typeof(BibliotecaContext).Assembly);
}
```

`ApplyConfigurationsFromAssembly` procura, no projeto do contexto, todas as classes que implementam `IEntityTypeConfiguration<T>` e aplica cada uma. Criou uma configuração nova, ela entra sozinha.

Uma boa notícia: **mover a configuração de lugar não muda o modelo**. Depois da reorganização, crie uma migration de teste; ela deve sair **vazia**. Se sair alguma coisa, algo se perdeu na mudança. Confira e remova a migration de teste.

:::frontend É separar o componente gigante
O mesmo instinto de quebrar um `App.tsx` de 800 linhas em componentes, um por arquivo, e importar. Nada muda na tela; muda a facilidade de achar as coisas.
:::

## E em produção?

Na sua máquina, `database update` está ótimo. Em produção, as opções são outras, porque a ferramenta `dotnet ef` normalmente nem está instalada no servidor, e muitas vezes quem aplica a mudança é um DBA.

**Script SQL idempotente**: gera um arquivo `.sql` com todas as migrations, cada uma protegida por um "se ainda não foi aplicada":

```bash
dotnet ef migrations script --idempotent -o atualizar.sql -p Biblioteca.Data -s Biblioteca.Console
```

*Idempotente* significa que rodar duas vezes dá o mesmo resultado que rodar uma: o script consulta a `__EFMigrationsHistory` antes de cada bloco. O DBA lê, aprova e executa.

**Bundle**: um executável que contém as migrations e aplica as pendentes:

```bash
dotnet ef migrations bundle -o atualizar-banco.exe -p Biblioteca.Data -s Biblioteca.Console
./atualizar-banco.exe --connection "Server=...;Database=...;"
```

Prático para pipelines de deploy.

**`db.Database.Migrate()` no início do programa**: aplica o que falta toda vez que o sistema sobe. Tentador e muito usado em projetos pequenos, mas arriscado com várias instâncias subindo ao mesmo tempo, e o usuário do banco da aplicação precisaria de permissão para alterar o esquema. Para a OficinaPro, enquanto for um console na sua máquina, `database update` pela ferramenta basta.

:::curso Roteiro do PDF "Migração para produção"
O PDF 24 da seção 6 traz um bom roteiro: testar em homologação, fazer backup, aplicar numa janela de manutenção, conferir a `__EFMigrationsHistory` e fazer testes rápidos (smoke tests) depois. Vale a leitura, mesmo que hoje você não vá usar.
:::

## O caminho inverso: scaffold

Tudo até aqui é **Code-First**: o código manda e o banco segue. Quando o banco já existe (um sistema legado), dá para gerar as entidades e o contexto **a partir** dele:

```bash
dotnet ef dbcontext scaffold "Server=.\SQLEXPRESS;Database=Legado;Integrated Security=True;TrustServerCertificate=True" Microsoft.EntityFrameworkCore.SqlServer -o Modelos -c LegadoContext
```

Isso é **Database-First**. As classes saem `partial` (para você estender sem editar o gerado) e com toda a configuração em Fluent API. Não vamos usar no projeto, mas é útil saber que existe quando cair num sistema antigo.

## Resumo do dia

:::resumo
- `EnsureCreated` não evolui um banco existente. **Migrations** aplicam só o que mudou, sem perder dados.
- Ferramenta `dotnet-ef` (versão igual à do EF) + pacote `Microsoft.EntityFrameworkCore.Design` no projeto de inicialização. `-p` = onde está o contexto; `-s` = quem executa.
- Ciclo: alterar o modelo → `migrations add` → **revisar** → `database update`.
- `Up` aplica, `Down` desfaz. A `__EFMigrationsHistory` registra o que cada banco já recebeu.
- O **snapshot** é a foto do modelo; nunca edite à mão.
- `migrations remove` só antes de aplicar (ou depois de voltar com `database update Anterior`) e nunca depois de publicar.
- Renomear vira Drop + Add: **leia o aviso de perda de dados** e troque por `RenameColumn`.
- `migrationBuilder.Sql` para dados e objetos que o modelo não descreve.
- `IEntityTypeConfiguration<T>` + `ApplyConfigurationsFromAssembly` para organizar.
- Produção: script `--idempotent` ou bundle.
- Amanhã começa a segunda parte do plano: **Clean Architecture**.
:::
