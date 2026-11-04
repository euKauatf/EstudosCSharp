## Duas pessoas, a mesma OS

Com a API no ar e a tela do balcão funcionando, a OficinaPro deixou de ter um usuário só. Agora imagine uma terça-feira comum:

- 10h00: a Ana, no balcão, abre a OS 42 na tela. Status: EmExecucao.
- 10h01: o Bruno, na oficina, abre a mesma OS no tablet. Status: EmExecucao.
- 10h02: o cliente liga desistindo. A Ana clica em **Cancelar**. O domínio confere: EmExecucao pode ser cancelada. Salvo.
- 10h03: o Bruno termina o serviço e clica em **Concluir**. O domínio confere: no objeto **dele**, carregado às 10h01, o status é EmExecucao, que pode ser concluída. Salvo.

Resultado: a OS está Concluida. O cancelamento da Ana sumiu sem ninguém perceber, e a regra "OS cancelada não muda de status", que você protegeu com tanto cuidado no dia 9, foi violada. O domínio não errou: ele decidiu com base em dados que **já estavam velhos**.

Isso se chama **lost update** (atualização perdida), e é o assunto central de hoje. Antes dele, vamos ver as transações, que são a outra metade de "várias coisas acontecendo ao mesmo tempo".

## Transações: revisão e o que faltava

Você já conhece a **transação implícita** (dia 7): cada `SaveChanges` roda todos os seus comandos numa transação. Ou tudo é gravado, ou nada. Na maior parte do tempo, isso basta: monte todas as mudanças da operação e chame `SaveChanges` uma vez (é o que a unidade de trabalho do dia 10 faz).

Mas há situações em que um `SaveChanges` só não cobre a operação inteira:

- você precisa de **dois** `SaveChanges` (por exemplo, o segundo precisa do id gerado no primeiro e não dá para usar navegação)
- você mistura `SaveChanges` com **`ExecuteUpdate`/`ExecuteDelete`** ou SQL bruto, que, como visto no dia 7, rodam **fora** da transação do `SaveChanges`

Nesses casos, você abre uma **transação explícita**:

```csharp
await using var transacao = await db.Database.BeginTransactionAsync();

// 1. registra a devolução (SaveChanges)
emprestimo.Devolver();
await db.SaveChangesAsync();

// 2. zera multas antigas do leitor (ExecuteUpdate, comando direto)
await db.Multas
    .Where(m => m.LeitorId == emprestimo.LeitorId && m.Data < limite)
    .ExecuteUpdateAsync(s => s.SetProperty(m => m.Valor, 0m));

await transacao.CommitAsync(); // só aqui as duas coisas passam a valer
```

O ponto mais importante está no que **não** está escrito: não há `catch` com `Rollback`. Se qualquer linha lançar uma exceção antes do `CommitAsync`, o `await using` descarta a transação, e uma transação descartada sem commit é **desfeita** (rollback) automaticamente. O padrão do curso, com `try/catch` e `Rollback()` explícito, também funciona; o `using` só garante que você não esqueça.

:::frontend Pense num "tudo ou nada" que atravessa várias chamadas
É como se várias chamadas à API ficassem "pendentes" até um último sinal de confirmação, e qualquer falha no caminho desfizesse todas. No front, você teria que implementar isso à mão com compensações. No banco, é um recurso nativo.
:::

Na arquitetura dos dias 9 e 10, quem conhece transação é a Infraestrutura. Uma forma limpa de oferecer isso à Aplicação é a unidade de trabalho ganhar um método que recebe a operação inteira:

```csharp
public interface IUnidadeDeTrabalho
{
    Task<int> SalvarAsync();
    Task ExecutarEmTransacaoAsync(Func<Task> operacao);
}
```

O caso de uso passa a operação; a Infraestrutura abre a transação, executa, faz commit (ou deixa desfazer). A Aplicação continua sem saber que existe EF Core.

:::curso Erro no PDF de recursos avançados
Na lista de "cenários de concorrência otimista", o PDF da seção 9 cita *dirty read*, *non-repeatable read* e *phantom read*. Esses são fenômenos de **nível de isolamento** de transações (o quanto uma transação enxerga do que outras estão fazendo). O problema que a concorrência otimista resolve é outro: o **lost update** desta lição.
:::

## Concorrência: otimista × pessimista

Voltando à Ana e ao Bruno. Uma transação não resolve o problema deles: cada um salvou numa transação própria, curta, perfeitamente válida. O problema é o **tempo entre ler e salvar**, que numa tela pode ser de segundos ou de horas, e durante o qual outra pessoa pode mudar o dado.

Existem duas filosofias:

| | Pessimista | Otimista |
|---|---|---|
| Suposição | "conflitos são comuns" | "conflitos são raros" |
| Como | **trava** a linha ao ler; os outros esperam | não trava nada; **confere** na hora de salvar se alguém mudou |
| Custo | esperas, timeouts, deadlocks; não serve para telas abertas por minutos | quase nenhum; quando há conflito, alguém precisa refazer |
| No EF Core | SQL bruto com dicas de lock, dentro de transação | nativo: **tokens de concorrência** |

Para sistemas web, a resposta quase sempre é a **otimista**: você não pode travar uma OS durante os minutos em que a Ana fica olhando para a tela. É o que vamos usar.

## Concorrência otimista com RowVersion

A ideia é simples: cada linha da tabela ganha uma coluna de **versão**, que o banco muda sozinho a cada `UPDATE`. Quem lê a linha guarda a versão que leu. Na hora de salvar, o `UPDATE` só é aplicado **se a versão ainda for a mesma**. Se alguém salvou no meio do caminho, a versão mudou, o `UPDATE` não encontra a linha e o conflito é detectado.

No SQL Server, essa coluna tem um tipo próprio, `rowversion`, que o banco incrementa automaticamente. No EF Core:

```csharp
public class Encomenda
{
    public int Id { get; private set; }
    // ...
    [Timestamp]
    public byte[] RowVersion { get; private set; } = [];
}
```

Ou, pela Fluent API, `builder.Property(e => e.RowVersion).IsRowVersion();`. Depois de uma migration, a tabela ganha a coluna, e todo `UPDATE` e `DELETE` dessa entidade passa a ser gerado assim:

```sql Gerado
UPDATE [Encomendas] SET [Status] = @p0
OUTPUT INSERTED.[RowVersion]
WHERE [Id] = @p1 AND [RowVersion] = @p2;   -- @p2 = a versão que foi LIDA
```

Repare em duas coisas. O `WHERE` agora tem a versão original. E o `OUTPUT` traz de volta a versão **nova**, que o EF guarda no objeto (para um próximo salvamento funcionar).

Se o `UPDATE` afetar **zero** linhas, o EF sabe que a versão mudou desde a leitura e lança `DbUpdateConcurrencyException`. Nada é gravado. Rode o "Veja funcionando" desta página: ele mostra a Ana e o Bruno com e sem o token.

:::dica Por campo, em vez de por linha
Também é possível marcar só algumas propriedades como token, com `[ConcurrencyCheck]` ou `.IsConcurrencyToken()`. Aí o `WHERE` confere o valor original **daquele campo**. É útil em bancos sem `rowversion`, ou quando só certos campos importam. Para a OficinaPro, a versão por linha é mais simples e mais segura.
:::

### O que fazer com o conflito

Quando a exceção chega, há algumas estratégias:

1. **Abortar e avisar** (a recomendada): "Esta OS foi alterada por outra pessoa. Recarregue e tente de novo." O usuário vê o estado atual e decide.
2. **Recarregar e reaplicar**: buscar os valores atuais do banco e tentar de novo automaticamente. Perigoso: foi exatamente reaplicar sobre dados que mudaram que causou o problema.
3. **O último vence**: sobrescrever, copiando os valores do banco para os originais. É o comportamento de quando não há token, só que de propósito.

A exceção traz o que é preciso para qualquer uma delas:

```csharp
catch (DbUpdateConcurrencyException ex)
{
    var entrada = ex.Entries.Single();
    var noBanco = await entrada.GetDatabaseValuesAsync(); // null se a linha foi apagada

    // estratégia 1: avisar quem está tentando salvar
    throw new ConflitoDeConcorrenciaException("Esta encomenda foi alterada por outra pessoa.");
}
```

Na arquitetura em camadas, esse `catch` mora na **Infraestrutura** (na unidade de trabalho, em volta do `SaveChangesAsync`), e o que sobe é uma exceção **da Aplicação**, como a `ConflitoDeConcorrenciaException` acima. Assim a Aplicação e a API não precisam conhecer o tipo do EF. No tratador global do dia 12, ela vira o status que existe exatamente para isso: **409 Conflict**.

### O detalhe que derruba todo mundo na API

No console, o fluxo é conectado: o mesmo contexto lê e salva, e a versão lida fica guardada no ChangeTracker. Na API, não. Lembre do dia 7: o `GET` usa um contexto, o `PUT` usa outro. Se o `PUT` fizer o padrão buscar-aplicar-salvar, ele busca a OS **de novo**, com a versão **atual**, e a conferência sempre passa. A Ana e o Bruno continuam se atropelando.

A versão precisa **viajar até a tela do cliente e voltar**:

1. O DTO de leitura inclui a versão. Um `byte[]` vira, no JSON, uma string em base64 (`"AAAAAAAAB9E="`).
2. O cliente (a tela do balcão) guarda essa string junto com o resto da OS e a manda de volta no pedido de alteração.
3. A Infraestrutura, ao buscar a entidade para alterar, diz ao EF que a versão **original** é a que o cliente mandou, e não a que acabou de ler:

```csharp
db.Entry(encomenda).Property(e => e.RowVersion).OriginalValue = versaoQueOClienteViu;
```

Agora o `WHERE ... AND RowVersion = @p2` usa a versão da tela do usuário. Se alguém salvou depois que ele abriu a tela, conflito, 409.

:::frontend É o ETag / If-Match do HTTP
O HTTP tem um mecanismo padrão para isso: o servidor manda um cabeçalho `ETag` com a versão do recurso, e o cliente devolve no `If-Match` ao alterar; se não bater, `412 Precondition Failed`. A versão no DTO é a mesma ideia, dentro do corpo, que é como a maioria das APIs .NET faz (e como o projeto da API do curso faz, com o `RowVersion` no DTO e `Conflict()` no `catch`).
:::

### E a concorrência pessimista?

Para completar o quadro: quando você realmente precisa travar (por exemplo, reservar o último exemplar de um livro num processo curto), o caminho no SQL Server é ler com uma dica de lock, dentro de uma transação:

```csharp
await using var tx = await db.Database.BeginTransactionAsync();
var livro = await db.Livros
    .FromSql($"SELECT * FROM Livros WITH (UPDLOCK, ROWLOCK) WHERE Id = {id}")
    .SingleAsync();
// ninguém mais consegue travar esta linha até o commit
livro.ReservarExemplar();
await db.SaveChangesAsync();
await tx.CommitAsync();
```

Quem tentar ler a mesma linha com `UPDLOCK` espera até o commit. O `FromSql` é assunto de amanhã; guarde só a ideia de que é possível, e que é a exceção, não a regra.

## Sequências: o número da OS

Até agora, o número da OS é o `Id`. Funciona, mas mistura duas coisas: o `Id` é a identidade técnica da linha (a chave que as FKs usam), e o número da OS é um dado **de negócio**, que vai impresso no papel que o cliente leva para casa. O dono da oficina pode querer que as OS comecem em 1000, ou que o número não revele quantas OS já existem, ou migrar de um sistema antigo mantendo a numeração.

O SQL Server tem um objeto para gerar números em sequência, independente de qualquer tabela: a **sequence**.

```csharp OnModelCreating / configuração
modelBuilder.HasSequence<int>("NumeroEncomenda", schema: "biblioteca")
    .StartsAt(1000)
    .IncrementsBy(1);

builder.Property(e => e.Numero)
    .HasDefaultValueSql("NEXT VALUE FOR biblioteca.NumeroEncomenda");
```

`HasSequence` cria a sequência (numa migration). `HasDefaultValueSql` diz que, se o `INSERT` não informar o número, o banco pede o próximo à sequência. Na entidade, a propriedade fica com `private set`: quem define é o banco, e o EF lê o valor gerado de volta depois do `SaveChanges`, como faz com o `Id`.

:::atencao Sequências têm buracos
Se uma transação pega o número 1043 e depois é desfeita, o 1043 **não volta** para a fila: a próxima encomenda será 1044. Sequências garantem números únicos e crescentes, não números contíguos. Se a oficina exigir numeração sem buracos (uma exigência fiscal, por exemplo), é outro problema, bem mais difícil. Combine isso com o cliente antes.
:::

## Colunas calculadas

Algumas colunas são sempre derivadas de outras da mesma linha. O subtotal de um item de encomenda, por exemplo, é sempre quantidade × valor unitário. Em vez de calcular no C# e correr o risco de alguém gravar um subtotal errado, você pode deixar o **banco** calcular:

```csharp
builder.Property(i => i.Subtotal)
    .HasComputedColumnSql("[Quantidade] * [ValorUnitario]", stored: true);
```

- `stored: true` (coluna **persistida**): o valor é calculado quando a linha é gravada e fica armazenado. Ocupa espaço, mas pode ser indexado e não custa nada na leitura.
- `stored: false` (o padrão): calculado a cada leitura. Não ocupa espaço.

Na entidade, `public decimal Subtotal { get; private set; }`: ninguém atribui; o EF lê o valor de volta depois do `SaveChanges`. A expressão precisa ser **determinística** para ser persistida (sempre o mesmo resultado para os mesmos valores): `GETDATE()` não pode, porque muda a cada momento.

Uma pergunta justa: o total da OS da OficinaPro não poderia ser uma coluna calculada? Não diretamente: colunas calculadas só enxergam a **própria linha**, e o total depende de várias linhas de itens. Ele continua sendo responsabilidade do domínio (dia 9), ou de uma view (amanhã).

## Resumo do dia

:::resumo
- Cada `SaveChanges` é uma transação. Use uma **transação explícita** quando a operação tiver vários `SaveChanges` ou misturar com `ExecuteUpdate`/SQL. `await using` sem commit = rollback.
- **Lost update**: dois usuários leem, os dois salvam, o primeiro some. Regras do domínio decididas sobre dados velhos.
- **Pessimista** trava; **otimista** confere ao salvar. Na web, otimista.
- `[Timestamp]`/`IsRowVersion()`: o `UPDATE` ganha `AND RowVersion = @original`. Zero linhas afetadas = `DbUpdateConcurrencyException`.
- Estratégia recomendada: **abortar e avisar**. Na API: exceção da Aplicação → **409 Conflict**.
- Na API, a versão **viaja** no DTO até o cliente e volta, e vira o `OriginalValue`.
- **Sequências** para números de negócio, independentes do `Id`. Têm buracos.
- **Colunas calculadas** (`HasComputedColumnSql`), persistidas ou não, só com dados da própria linha.
- Amanhã, o último dia: SQL bruto, views, procedures e a **entrega final**.
:::
