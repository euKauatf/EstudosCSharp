import type { Dia, Termo } from '../../../tipos.ts'
import licao from '../licoes/dia-14.md?raw'

export const dia14: Dia = {
  numero: 14,
  titulo: 'SQL próprio, views, procedures e a entrega',
  resumo: 'FromSql, SqlQuery, ExecuteSql, views e stored procedures por migration, e a entrega final da OficinaPro.',
  assunto: 'EF Core',
  intro: [
    'O último dia tem duas metades. Na primeira, você aprende a escrever o próprio SQL sem abandonar o EF Core: para relatórios que o LINQ não expressa bem, e para views e procedures, que são comuns em bancos de empresas.',
    'Na segunda, a OficinaPro é entregue. Tudo o que foi construído em duas semanas passa por uma homologação de verdade, como um pull request num time: o cliente confere, aponta o que falta, e só então aceita.',
  ],
  estudar: [
    'Quando vale escrever SQL à mão',
    'FromSql, parâmetros pela interpolação e composição com LINQ',
    'FromSqlRaw e o perigo da concatenação',
    'SqlQuery<T> para DTOs e escalares (o alias Value)',
    'ExecuteSql para comandos',
    'Views por migration e mapeamento com HasNoKey e ToView',
    'Stored procedures por migration, chamada e a falta de composição',
    'Escolher a ferramenta certa e o roteiro da homologação',
  ],
  roteiro: [
    { tempo: '0h00 – 1h30', atividade: 'Ler até "Views" testando FromSql, SqlQuery e ExecuteSql num rascunho, com o log ligado.' },
    { tempo: '1h30 – 2h30', atividade: 'Ler até o fim. Criar uma view e uma procedure de rascunho pelo roteiro de migration.' },
    { tempo: '2h30 – 3h00', atividade: 'Pausa e teste rápido.' },
    { tempo: '3h00 – 6h30', atividade: 'Tarefas da OficinaPro: relatório em SQL, view, procedure, busca segura e a entrega final.' },
  ],
  licao,
  aulas: [
    { secao: 8, aulas: '150–158', sobre: 'FromSqlRaw, FromSql e SqlQuery (vídeo 2 e projetos 3 e 6), com o detalhe do AS Value.' },
    { secao: 8, aulas: '159–169', sobre: 'Stored procedures e views: criação, uso pelo EF e o roteiro por migration (PDF 25 e projetos 10 a 24). Questionário no PDF 26.' },
    { secao: 9, aulas: '170–175', sobre: 'Opcional: funções escalares e de tabela mapeadas com HasDbFunction.' },
  ],
  leituras: [
    { titulo: 'Consultas SQL', url: 'https://learn.microsoft.com/pt-br/ef/core/querying/sql-queries' },
    { titulo: 'Tipos de entidade sem chave (views)', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/keyless-entity-types' },
    { titulo: 'Migrations com SQL personalizado', url: 'https://learn.microsoft.com/pt-br/ef/core/managing-schemas/migrations/operations' },
    { titulo: 'Raw string literals no C#', url: 'https://learn.microsoft.com/pt-br/dotnet/csharp/language-reference/tokens/raw-string' },
    { titulo: 'Mapeamento de funções do banco', url: 'https://learn.microsoft.com/pt-br/ef/core/querying/user-defined-function-mapping' },
  ],
  quiz: [
    {
      pergunta: 'Em db.Clientes.FromSql($"SELECT * FROM Clientes WHERE Nome LIKE {termo}"), o que acontece com termo?',
      opcoes: ['É colado no SQL como texto', 'Vira um parâmetro (@p0), enviado separado', 'É escapado com aspas', 'Gera erro de compilação'],
      correta: 1,
      explicacao: 'FromSql recebe um FormattableString. Cada {} vira parâmetro: seguro contra SQL Injection.',
    },
    {
      pergunta: 'Qual destas linhas é vulnerável a SQL Injection?',
      opcoes: [
        'FromSql($"... WHERE Nome = {nome}")',
        'FromSqlRaw("... WHERE Nome = {0}", nome)',
        'FromSqlRaw($"... WHERE Nome = \'{nome}\'")',
        'SqlQuery<int>($"... WHERE Nome = {nome}")',
      ],
      correta: 2,
      explicacao: 'O $ monta a string antes de chegar ao FromSqlRaw: o valor do usuário vai colado no SQL.',
    },
    {
      pergunta: 'Você precisa de um relatório que devolve nome do mecânico, quantidade de OS e faturamento. Qual método?',
      opcoes: ['FromSql no DbSet de mecânicos', 'Database.SqlQuery<DTO>', 'ExecuteSql', 'Database.SqlQuery<Mecanico>'],
      correta: 1,
      explicacao: 'O resultado não é uma entidade. SqlQuery<T> casa as colunas com as propriedades do DTO.',
    },
    {
      pergunta: 'SqlQuery<int>($"SELECT COUNT(*) FROM Livros") falha. Por quê?',
      opcoes: ['COUNT não é suportado', 'Para escalares, a coluna precisa se chamar Value', 'Falta o ToList', 'int não é aceito'],
      correta: 1,
      explicacao: 'SELECT COUNT(*) AS Value FROM Livros. O EF lê o escalar por esse nome.',
    },
    {
      pergunta: 'Um tipo mapeado com HasNoKey().ToView(...)...',
      opcoes: ['Pode ser alterado e salvo', 'É somente leitura e as migrations não criam tabela para ele', 'Precisa de um Id', 'Cria a view sozinho'],
      correta: 1,
      explicacao: 'Sem chave, sem rastreamento. A view em si você cria numa migration com Sql().',
    },
    {
      pergunta: 'Depois de FromSql($"EXEC usp_ListarClientes"), você encadeia .Where(c => c.Ativo). O que acontece?',
      opcoes: ['Funciona: vira WHERE no SQL', 'Falha: EXEC não pode virar subconsulta', 'Filtra em memória', 'Ignora o Where'],
      correta: 1,
      explicacao: 'Procedure não compõe. Materialize com ToList logo depois do FromSql (e use IgnoreQueryFilters se a entidade tiver filtro global).',
    },
    {
      pergunta: 'Qual a ordem de preferência para uma alteração em massa simples?',
      opcoes: ['ExecuteSql, depois ExecuteUpdate', 'ExecuteUpdate (LINQ); ExecuteSql só se não couber', 'Stored procedure sempre', 'SaveChanges num laço'],
      correta: 1,
      explicacao: 'LINQ é verificado pelo compilador e sobrevive a renomeações. Desça para SQL só quando precisar.',
    },
  ],
  tarefas: [
    {
      id: 'd14-produtividade',
      titulo: 'Produtividade dos mecânicos',
      nivel: 'medio',
      exercita: ['SqlQuery<T>', 'raw string literal', 'parâmetros'],
      resumo:
        'Quero saber, num período, quantas OS cada mecânico atendeu e quanto elas faturaram. Pode escrever o SQL você mesmo.',
      criterios: [
        'Relatório escrito em SQL, devolvendo um DTO: mecânico, quantidade de OS concluídas ou entregues e faturamento',
        'Período (início e fim) como parâmetros, nunca concatenados',
        'Mecânicos sem OS no período também aparecem, com zero',
        'Endpoint na API e a SQL do log copiada em NOTAS.md mostrando os parâmetros',
      ],
      dica: 'Mecânico sem OS aparecendo com zero pede um tipo específico de JOIN e um cuidado com o SUM de nada.',
    },
    {
      id: 'd14-view',
      titulo: 'Painel de OS em aberto',
      nivel: 'medio',
      exercita: ['view por migration', 'HasNoKey', 'ToView'],
      resumo:
        'O balcão quer um painel com as OS que ainda não foram entregues: número, cliente, placa, status e há quantos dias o carro está na oficina. E o contador também quer acessar isso pelo Excel, direto no banco.',
      criterios: [
        'Uma view criada por migration, com Down que a remove',
        'Mapeada para um tipo somente leitura, fora do Domínio',
        'Consultada com LINQ, ordenada dos carros parados há mais tempo para os mais recentes',
        'Endpoint na API e o painel na tela do balcão',
      ],
      dica: 'A conta de dias pode ficar na própria view. Pense em qual data usar para as OS ainda sem saída.',
    },
    {
      id: 'd14-procedure',
      titulo: 'Fechamento do mês',
      nivel: 'desafio',
      exercita: ['stored procedure por migration', 'SqlQuery', 'sem composição'],
      resumo:
        'Todo dia 1º o contador me pede o fechamento do mês anterior. Quero isso numa procedure, porque o DBA da empresa que vai cuidar do banco prefere assim.',
      criterios: [
        'Procedure com ano e mês como parâmetros, criada por migration (com Down)',
        'Devolve: quantidade de OS entregues, faturamento total, ticket médio e o serviço mais vendido do mês',
        'Chamada pela Aplicação sem que ela conheça o EF; endpoint na API',
        'Em NOTAS.md: o que aconteceu quando você tentou encadear LINQ depois do EXEC',
      ],
      dica: 'Uma procedure pode devolver uma linha só, com várias colunas. Um DTO com essas colunas resolve.',
    },
    {
      id: 'd14-busca-segura',
      titulo: 'Busca de clientes à prova de ataque',
      nivel: 'facil',
      exercita: ['FromSql', 'SQL Injection', 'filtro global'],
      resumo:
        'A busca de clientes por nome, telefone ou placa vai ser escrita em SQL. Quero ver você tentando invadir a própria busca e falhando.',
      criterios: [
        'Busca em SQL com FromSql, devolvendo clientes, com o termo como parâmetro',
        'Os clientes desativados (dia 6) continuam escondidos da busca',
        'Teste com o termo  \' OR 1=1 --  devolve vazio, e o log mostra o termo como parâmetro',
        'Em NOTAS.md: a versão vulnerável (sem rodar em produção!) e por que ela seria perigosa',
      ],
      dica: 'Repare se o filtro global foi aplicado em volta do seu SQL. Com SELECT, ele compõe; com EXEC, não.',
    },
    {
      id: 'd14-entrega',
      titulo: 'Entrega final da OficinaPro',
      nivel: 'desafio',
      exercita: ['tudo'],
      resumo:
        'Chegou a hora. Quero receber a OficinaPro pronta para eu homologar. Quando terminar, me chame e peça a homologação: vou ler o código, recriar o banco e usar o sistema.',
      criterios: [
        'A solução compila sem avisos e dotnet test passa inteiro',
        'Um banco novo, criado só com dotnet ef database update, tem tudo: tabelas, seed, sequência, view e procedure',
        'Um README na raiz explica como rodar a API, a tela do balcão e as migrations, e quais são as camadas',
        'Fluxo completo pela tela do balcão: abrir OS → diagnóstico → execução → concluir → entregar, e a OS aparece no fechamento do mês',
        'NOTAS.md revisado: as respostas dos 14 dias estão lá, e você reescreveu qualquer uma que hoje responderia diferente',
      ],
      dica: 'Antes de me chamar, faça a sua própria homologação: apague o banco, clone o repositório numa pasta nova e siga o seu README como se fosse outra pessoa.',
    },
  ],
}

export const termos14: Termo[] = [
  { termo: 'FromSql', dia: 14, definicao: 'SQL escrito à mão que devolve entidades; interpolação vira parâmetro e aceita LINQ depois.' },
  { termo: 'FromSqlRaw', dia: 14, definicao: 'Versão que recebe string comum, para SQL dinâmico. Valores sempre como parâmetros.' },
  { termo: 'SqlQuery<T>', dia: 14, definicao: 'SQL que devolve DTOs ou escalares (coluna Value), sem rastreamento.' },
  { termo: 'ExecuteSql', dia: 14, definicao: 'Executa um comando SQL sem resultado e devolve as linhas afetadas.' },
  { termo: 'FormattableString', dia: 14, definicao: 'String interpolada que guarda o texto e os valores separados, permitindo transformá-los em parâmetros.' },
  { termo: 'Raw string literal', dia: 14, definicao: 'String com """ que aceita várias linhas, aspas e barras sem escape.', frontend: 'A template string com crase do JavaScript.' },
  { termo: 'View', dia: 14, definicao: 'Consulta salva no banco com nome, consultada como tabela.' },
  { termo: 'Keyless entity type', dia: 14, definicao: 'Tipo mapeado sem chave (HasNoKey): só leitura, usado para views e resultados de SQL.' },
  { termo: 'Stored procedure', dia: 14, definicao: 'Programa SQL salvo no banco, com parâmetros e lógica. Chamado com EXEC; não compõe com LINQ.' },
  { termo: 'Homologação', dia: 14, definicao: 'Conferência da entrega pelo cliente contra os critérios de aceite, antes de aceitá-la.' },
]
