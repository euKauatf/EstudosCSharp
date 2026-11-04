import type { Dia, Termo } from '../../../tipos.ts'
import licao from '../licoes/dia-03.md?raw'

export const dia03: Dia = {
  numero: 3,
  titulo: 'Modelando: Data Annotations e Fluent API',
  resumo: 'Tamanhos, tipos, nulos, precisão, schemas, valores padrão e o seed do banco.',
  assunto: 'EF Core',
  intro: [
    'Ontem o EF Core decidiu tudo sozinho. Hoje você assume o controle: diz exatamente como cada propriedade deve ser guardada, de dois jeitos diferentes, e entende quando cada um vale a pena.',
    'É o dia em que a primeira demanda do cliente fica completa: o catálogo de serviços e peças, com o banco do jeito que ele pediu, já nascendo com dados.',
  ],
  estudar: [
    'A ordem de prioridade: convenções, Data Annotations e Fluent API',
    'Key, Required, MaxLength, Unicode, Column, Precision, Table e NotMapped',
    'OnModelCreating, Entity<T>(), Property(...) e o encadeamento fluente',
    'varchar × nvarchar e o que significa decimal(10,2)',
    'Identity, ValueGeneratedNever, HasDefaultValue e HasDefaultValueSql',
    'A armadilha do valor "vazio" do tipo C# com DEFAULT do banco',
    'Seed com HasData: Id obrigatório e valores fixos',
    'O EF Core não valida antes de salvar: DbUpdateException e InnerException',
  ],
  roteiro: [
    { tempo: '0h00 – 1h30', atividade: 'Ler a lição até "Qual das duas usar?". Reproduzir os dois jeitos num projeto de rascunho e comparar o CREATE TABLE.' },
    { tempo: '1h30 – 2h30', atividade: 'Ler valores gerados, seed e validação. Testar a armadilha do valor vazio de propósito.' },
    { tempo: '2h30 – 3h00', atividade: 'Pausa e teste rápido.' },
    { tempo: '3h00 – 6h00', atividade: 'Tarefas da OficinaPro: a Demanda nº 1 completa, do schema ao seed, e a pergunta de entrevista.' },
  ],
  licao,
  aulas: [
    { secao: 2, aulas: '22–28', sobre: 'Convenções, Data Annotations × Fluent API, nomes, tipos, tamanhos, nulos e valores padrão.' },
    { secao: 2, aulas: '29–31', sobre: 'Seed com HasData.' },
    { secao: 3, aulas: '39, 47–48', sobre: 'Precisão de decimais e string × nvarchar com Data Annotations e Fluent API.' },
  ],
  leituras: [
    { titulo: 'Criando e configurando um modelo', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/' },
    { titulo: 'Propriedades de entidade (tipos, tamanho, precisão, Unicode)', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/entity-properties' },
    { titulo: 'Valores gerados', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/generated-properties' },
    { titulo: 'Propagação de dados (seed)', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/data-seeding' },
  ],
  quiz: [
    {
      pergunta: 'A classe tem [MaxLength(100)] em Nome, e o OnModelCreating tem HasMaxLength(150) para a mesma propriedade. Qual tamanho a coluna terá?',
      opcoes: ['100', '150', 'nvarchar(max), porque deu conflito', 'Erro ao montar o modelo'],
      correta: 1,
      explicacao: 'A Fluent API tem prioridade sobre as Data Annotations, que têm prioridade sobre as convenções. Por isso não se configura a mesma coisa dos dois jeitos: quem lê a classe é enganado.',
    },
    {
      pergunta: 'Qual coluna é a mais adequada para um código de peça como "FLT-0001"?',
      opcoes: ['nvarchar(max)', 'nvarchar(20)', 'varchar(20)', 'char(8)'],
      correta: 2,
      explicacao: 'O código tem tamanho conhecido e só usa letras sem acento, números e hífen. varchar (sem Unicode) ocupa metade do nvarchar. char(8) quebraria se um código tiver tamanho diferente.',
    },
    {
      pergunta: 'O que decimal(10,2) aceita?',
      opcoes: [
        'Até 10 casas decimais',
        '10 dígitos antes da vírgula e 2 depois',
        '10 dígitos no total, 2 deles depois da vírgula',
        'Números de 10,00 a 99,99',
      ],
      correta: 2,
      explicacao: 'Precisão é o total de dígitos, escala é quantos ficam depois da vírgula. decimal(10,2) vai até 99.999.999,99.',
    },
    {
      pergunta: 'Qual destas configurações só existe na Fluent API?',
      opcoes: ['Tamanho máximo', 'Nome da coluna', 'Valor padrão do banco (DEFAULT GETDATE())', 'Precisão de decimal'],
      correta: 2,
      explicacao: 'HasDefaultValueSql não tem atributo equivalente (o [DatabaseGenerated(Computed)] só avisa que o banco gera o valor). Chave composta também é só Fluent API.',
    },
    {
      pergunta: 'EstoqueMinimo é int com HasDefaultValue(5). Você grava uma peça com EstoqueMinimo = 0. O que fica no banco?',
      opcoes: ['0', '5', 'NULL', 'Erro de validação'],
      correta: 1,
      explicacao: '0 é o valor "vazio" do int. O EF entende que você não informou, não envia a coluna, e o banco aplica o DEFAULT 5. É a armadilha do valor sentinela.',
    },
    {
      pergunta: 'Por que o HasData exige que o Id seja informado, mesmo com IDENTITY?',
      opcoes: [
        'Porque o SQL Server não gera Id durante o seed',
        'Porque o seed faz parte do modelo e o EF precisa identificar cada linha para atualizá-la ou removê-la no futuro',
        'Porque o Id é usado como ordem de inserção',
        'Não exige: é só uma recomendação',
      ],
      correta: 1,
      explicacao: 'O seed é versionado junto com o modelo. Sem a chave, o EF não saberia qual linha corresponde a qual objeto ao comparar versões (isso fica claro com migrations, no dia 8).',
    },
    {
      pergunta: 'Com [Required] na propriedade, o que o EF Core faz se você tentar salvar o valor null nela?',
      opcoes: [
        'Lança ValidationException antes de enviar ao banco',
        'Envia o comando, o banco recusa, e chega uma DbUpdateException',
        'Grava uma string vazia no lugar',
        'Ignora a propriedade no INSERT',
      ],
      correta: 1,
      explicacao: 'O EF Core não valida Data Annotations ao salvar (o EF6 validava). O atributo serve para criar a coluna NOT NULL; quem recusa é o banco.',
    },
  ],
  tarefas: [
    {
      id: 'd3-schema',
      titulo: 'Schema e nomes de tabela',
      nivel: 'facil',
      exercita: ['schema', 'ToTable', 'Table'],
      resumo:
        'Daqui a pouco o banco vai ter muitas tabelas. Quero as da oficina separadas num schema próprio, nada de dbo.',
      criterios: [
        'Todas as tabelas no schema "oficina"',
        'Tabelas chamadas exatamente Servicos e Pecas',
        'Conferido no SSMS: oficina.Servicos e oficina.Pecas',
      ],
      dica: 'Existe uma configuração que muda o schema de todas as tabelas de uma vez, no ModelBuilder.',
    },
    {
      id: 'd3-servico-annotations',
      titulo: 'Serviço configurado só com Data Annotations',
      nivel: 'medio',
      exercita: ['Data Annotations', 'MaxLength', 'Precision', 'nulos'],
      resumo:
        'Quero ver que você domina os dois jeitos. O Serviço vai ser configurado só com atributos na classe, sem nenhuma linha de Fluent API para ele.',
      criterios: [
        'Nome obrigatório com no máximo 100 caracteres; descrição opcional com no máximo 500',
        'Preço base com 2 casas decimais e precisão adequada (sem o aviso do decimal no log)',
        'Tempo estimado em minutos, ativo (todo serviço nasce ativo) e data de cadastro',
        'A data de cadastro é preenchida pelo BANCO quando o serviço é inserido',
        'Nenhuma configuração do Serviço no OnModelCreating, exceto o que só a Fluent API consegue fazer (explique num comentário)',
      ],
      dica: 'Releia a tabela de equivalência: uma das exigências não tem atributo. Pense em qual atributo avisa o EF que o banco gera o valor, e onde o DEFAULT em si precisa ser declarado.',
    },
    {
      id: 'd3-peca-fluent',
      titulo: 'Peça configurada só com Fluent API',
      nivel: 'medio',
      exercita: ['Fluent API', 'IsUnicode', 'HasDefaultValue'],
      resumo:
        'A Peça vai pelo outro caminho: a classe fica limpa, sem nenhum atributo, e tudo vai para o OnModelCreating.',
      criterios: [
        'Código obrigatório, até 20 caracteres, sem Unicode (varchar)',
        'Nome obrigatório até 120; fabricante opcional até 80',
        'Preço de custo e de venda com 2 casas decimais',
        'Estoque mínimo com padrão 5 definido NO BANCO',
        'A classe Peca não tem nenhum atributo',
      ],
      dica: 'Um bloco modelBuilder.Entity<Peca>(...) com uma linha Property(...) para cada exigência. Depois, confira tudo no CREATE TABLE gerado pelo SSMS.',
    },
    {
      id: 'd3-seed',
      titulo: 'O banco nasce com o catálogo',
      nivel: 'medio',
      exercita: ['HasData', 'valores fixos'],
      resumo:
        'Não quero cadastrar tudo à mão toda vez que o banco é recriado. Ele deve nascer com o catálogo básico da oficina.',
      criterios: [
        'Pelo menos 8 serviços e 10 peças realistas (nomes e preços de oficina de verdade)',
        'Ids informados e nenhum valor que muda a cada execução (nada de DateTime.Now)',
        'Pelo menos 2 peças abaixo do estoque mínimo, para o relatório de reposição ter o que mostrar',
        'O console continua incluindo 1 serviço e 2 peças depois do seed, e os Ids novos começam depois dos do seed',
      ],
      dica: 'A data de cadastro do seed precisa de um valor fixo, como new DateTime(2026, 1, 10). Se você usar a armadilha do valor vazio a seu favor, pense no que acontece com essa data.',
    },
    {
      id: 'd3-entrevista',
      titulo: 'Pergunta de entrevista: serviço sem nome',
      nivel: 'desafio',
      exercita: ['DbUpdateException', 'nulos', 'investigação'],
      resumo:
        'Antes de aceitar a entrega, quero saber se você entende o que construiu. O que acontece se alguém tentar salvar um serviço sem nome? Onde o erro nasce: no C#, no EF ou no banco?',
      criterios: [
        'Teste dois casos no console: nome igual a string vazia e nome igual a null',
        'Trate a exceção com try/catch e mostre a mensagem do erro original do banco',
        'Escreva a resposta num arquivo NOTAS.md na raiz do projeto: o que aconteceu em cada caso e por quê',
        'A resposta cita o papel do compilador (Nullable), do EF Core e do banco',
      ],
      dica: 'A mensagem mais útil não está na exceção que você captura, mas numa propriedade dela. E repare: uma string vazia é nula?',
    },
  ],
}

export const termos03: Termo[] = [
  { termo: 'Data Annotations', dia: 3, definicao: 'Atributos escritos sobre classes e propriedades ([Key], [MaxLength]...) que configuram o mapeamento.', frontend: 'Decorators do TypeScript, como @Column no TypeORM.' },
  { termo: 'Fluent API', dia: 3, definicao: 'Configuração do modelo em código, no OnModelCreating, com métodos encadeados. Tem prioridade sobre as Data Annotations.' },
  { termo: 'OnModelCreating', dia: 3, definicao: 'Método do DbContext chamado uma vez para montar o modelo. Recebe o ModelBuilder.' },
  { termo: 'Schema', dia: 3, definicao: 'Agrupamento de tabelas dentro de um banco (dbo é o padrão do SQL Server).', frontend: 'Uma pasta de módulos.' },
  { termo: 'varchar × nvarchar', dia: 3, definicao: 'Texto sem Unicode (1 byte por caractere) × com Unicode (2 bytes, aceita qualquer alfabeto e acentos).' },
  { termo: 'Precisão e escala', dia: 3, definicao: 'Em decimal(p,s): p é o total de dígitos e s quantos ficam depois da vírgula.' },
  { termo: 'Identity', dia: 3, definicao: 'Coluna numerada automaticamente pelo banco. Números apagados não são reaproveitados.', frontend: 'Um autoincremento.' },
  { termo: 'DEFAULT', dia: 3, definicao: 'Valor que o banco usa quando o INSERT não informa a coluna. No EF: HasDefaultValue / HasDefaultValueSql.' },
  { termo: 'Valor sentinela', dia: 3, definicao: 'O valor que o EF considera "não informado" (por padrão, o default do tipo: 0, false...). Com ele, a coluna não é enviada e o DEFAULT do banco vale.' },
  { termo: 'HasData (seed)', dia: 3, definicao: 'Dados que fazem parte do modelo e são inseridos quando o banco é criado. Exigem chave e valores fixos.' },
  { termo: 'DbUpdateException', dia: 3, definicao: 'Exceção lançada quando o banco recusa um comando do SaveChanges. O erro original fica em InnerException.' },
]
