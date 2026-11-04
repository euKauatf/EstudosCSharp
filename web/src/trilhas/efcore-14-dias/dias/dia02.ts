import type { Dia, Termo } from '../../../tipos.ts'
import licao from '../licoes/dia-02.md?raw'

export const dia02: Dia = {
  numero: 2,
  titulo: 'Banco relacional e o primeiro DbContext',
  resumo: 'Tabelas, chaves e SQL básico; depois o EF Core criando o banco, gravando e lendo.',
  assunto: 'EF Core',
  intro: [
    'Hoje você conhece as duas pontas da ponte: de um lado, o banco relacional, com tabelas, chaves e SQL; do outro, o EF Core, que traduz seus objetos C# para esse mundo e de volta.',
    'No fim do dia, a OficinaPro sai da memória e passa a viver num banco de verdade no seu SQL Server Express. E você vai conseguir ler cada comando SQL que o EF Core enviou para isso.',
  ],
  estudar: [
    'Tabela, linha, coluna, chave primária, chave estrangeira e normalização',
    'SQL de leitura: SELECT, WHERE, ORDER BY, INSERT, UPDATE, DELETE e JOIN',
    'Instância, banco, schema e autenticação do Windows no SQL Server Express',
    'O que um ORM resolve e as peças do EF Core: entidade, DbContext, DbSet, provider, modelo',
    'Connection string, OnConfiguring, EnsureDeleted e EnsureCreated',
    'Add/AddRange + SaveChanges, e o Id preenchido depois do INSERT',
    'ToList, FirstOrDefault, Find e o log do SQL com LogTo',
  ],
  roteiro: [
    { tempo: '0h00 – 1h15', atividade: 'Ler a lição até "SQL em 20 minutos" e testar os comandos SQL no SSMS num banco de rascunho.' },
    { tempo: '1h15 – 2h45', atividade: 'Ler do ORM até "Lendo". Rodar o passo a passo do "Veja funcionando".' },
    { tempo: '2h45 – 3h15', atividade: 'Pausa.' },
    { tempo: '3h15 – 4h00', atividade: 'Terminar a lição (log do SQL e convenções) e fazer o teste rápido.' },
    { tempo: '4h00 – 6h00', atividade: 'Tarefas da OficinaPro: projeto Data, contexto, banco no ar, gravar e ler com o SQL visível.' },
  ],
  licao,
  aulas: [
    { secao: 1, aulas: '1–12', sobre: 'Conceitos de banco relacional (PDF da aula 12), ADO.NET × EF Core e a estrutura do projeto JcmSoft.' },
    { secao: 2, aulas: '13–21', sobre: 'Primeira entidade, DbContext, DbSet, OnConfiguring e criação do banco com EnsureCreated.' },
    { secao: 2, aulas: '29–34', sobre: 'Inserindo dados com Add/AddRange e lendo com ToList e FirstOrDefault.' },
  ],
  leituras: [
    { titulo: 'Visão geral do Entity Framework Core', url: 'https://learn.microsoft.com/pt-br/ef/core/' },
    { titulo: 'Introdução ao EF Core (primeiro app)', url: 'https://learn.microsoft.com/pt-br/ef/core/get-started/overview/first-app' },
    { titulo: 'Tempo de vida, configuração e inicialização do DbContext', url: 'https://learn.microsoft.com/pt-br/ef/core/dbcontext-configuration/' },
    { titulo: 'Log simples (LogTo)', url: 'https://learn.microsoft.com/pt-br/ef/core/logging-events-diagnostics/simple-logging' },
  ],
  quiz: [
    {
      pergunta: 'Para que serve uma chave estrangeira (FK)?',
      opcoes: [
        'Para identificar cada linha de forma única',
        'Para apontar para a linha de outra tabela, com o banco garantindo que ela existe',
        'Para deixar a consulta mais rápida',
        'Para criptografar a coluna',
      ],
      correta: 1,
      explicacao: 'A FK guarda a chave de outra tabela (AutorId em Livros, por exemplo) e o banco recusa valores que não existem lá. Identificar a linha é papel da chave primária.',
    },
    {
      pergunta: 'O que acontece no banco quando você chama db.Pecas.Add(peca)?',
      opcoes: [
        'Um INSERT é enviado na hora',
        'Nada: o contexto só anota que a peça é nova (estado Added)',
        'A peça é validada pelo banco, mas não é gravada',
        'Abre uma transação que fica esperando o SaveChanges',
      ],
      correta: 1,
      explicacao: 'Add só registra a intenção no ChangeTracker. Quem fala com o banco é o SaveChanges, que gera os comandos para tudo o que foi anotado.',
    },
    {
      pergunta: 'Depois de Add e SaveChanges, por que o Id do objeto deixa de ser 0?',
      opcoes: [
        'O EF calcula o próximo número sozinho antes de inserir',
        'O banco gera o Id (IDENTITY) e o EF lê o valor devolvido pelo OUTPUT INSERTED.[Id]',
        'O SaveChanges cria um objeto novo com o Id certo',
        'O Id só é preenchido quando você consulta de novo',
      ],
      correta: 1,
      explicacao: 'Quem numera é o banco. O EF pede o valor de volta com OUTPUT INSERTED e copia para o mesmo objeto que você adicionou.',
    },
    {
      pergunta: 'Sem nenhuma configuração, uma propriedade "string Nome" vira qual coluna no SQL Server?',
      opcoes: ['varchar(255) NULL', 'nvarchar(max) NOT NULL', 'nvarchar(100) NOT NULL', 'text NULL'],
      correta: 1,
      explicacao: 'Por convenção, string sem tamanho vira nvarchar(max), e sem o "?" (com Nullable ligado) vira NOT NULL. Amanhã você aprende a limitar o tamanho.',
    },
    {
      pergunta: 'Por que é um problema usar EnsureDeleted + EnsureCreated num sistema em produção?',
      opcoes: [
        'Porque são lentos',
        'Porque EnsureDeleted apaga o banco com todos os dados, e EnsureCreated não atualiza tabelas que já existem',
        'Porque não funcionam com SQL Server',
        'Porque exigem senha de administrador',
      ],
      correta: 1,
      explicacao: 'O par serve para recriar do zero, o que é ótimo para estudar. Evoluir um banco com dados reais é trabalho das migrations (dia 8).',
    },
    {
      pergunta: 'O que o Find(5) faz de diferente de FirstOrDefault(x => x.Id == 5)?',
      opcoes: [
        'Nada, são idênticos',
        'Find primeiro procura entre os objetos que o contexto já rastreia e só vai ao banco se não achar',
        'Find lança exceção se não achar',
        'Find só funciona com Id do tipo Guid',
      ],
      correta: 1,
      explicacao: 'Find busca pela chave primária e olha antes no ChangeTracker. Se o objeto já foi carregado nesse contexto, nem vai ao banco. Se não achar em lugar nenhum, devolve null.',
    },
  ],
  tarefas: [
    {
      id: 'd2-projeto-data',
      titulo: 'Projeto de acesso a dados',
      nivel: 'facil',
      exercita: ['projetos', 'NuGet', 'referências'],
      resumo:
        'Quero o acesso ao banco num projeto separado. As regras do negócio (Domain) não podem saber que existe banco de dados.',
      criterios: [
        'Novo projeto de biblioteca OficinaPro.Data na solution',
        'Data referencia Domain; Console referencia Data; Domain não referencia ninguém',
        'Pacote do provider do SQL Server instalado só no projeto Data',
        '"dotnet build" com 0 avisos (inclusive avisos de vulnerabilidade do NuGet)',
      ],
      dica: 'Se aparecer NU1902/NU1903, leia o aviso: ele diz o nome do pacote indireto vulnerável. Instale esse pacote direto no projeto Data para forçar uma versão corrigida.',
    },
    {
      id: 'd2-contexto',
      titulo: 'OficinaContext e o banco no ar',
      nivel: 'medio',
      exercita: ['DbContext', 'DbSet', 'connection string', 'EnsureCreated'],
      resumo:
        'Crie o contexto da oficina com as tabelas de serviços e peças, apontando para um banco OficinaProDb no SQL Express local. Por enquanto pode recriar o banco toda vez que rodar.',
      criterios: [
        'Classe OficinaContext no projeto Data, com um DbSet para serviços e outro para peças',
        'Conecta em .\\SQLEXPRESS, banco OficinaProDb, autenticação do Windows',
        'O console recria o banco ao iniciar e avisa na tela que fez isso',
        'No SSMS aparecem o banco OficinaProDb e as duas tabelas',
      ],
      dica: 'Se der erro de certificado ao conectar, releia a tabela da connection string. Se o banco já existir de antes, o EnsureDeleted cuida dele.',
    },
    {
      id: 'd2-gravar-ler',
      titulo: 'Gravar e ler de verdade',
      nivel: 'medio',
      exercita: ['Add', 'AddRange', 'SaveChanges', 'ToList', 'FirstOrDefault'],
      resumo:
        'Agora o catálogo de ontem vai para o banco. Quero ver no console a inclusão e as consultas acontecendo.',
      criterios: [
        'Inclui 1 serviço e mostra o Id que ele recebeu',
        'Inclui 2 peças de uma vez só (um único SaveChanges)',
        'Lista todos os serviços com nome, preço em R$ e se está ativo',
        'Lista todas as peças',
        'Busca uma peça pelo código: mostra os dados se achar, mensagem amigável se não achar',
      ],
      dica: 'Imprima o Id antes e depois do SaveChanges para ver a diferença. Para a busca, é o mesmo método de ontem, agora em cima do DbSet.',
    },
    {
      id: 'd2-sql',
      titulo: 'Mostrar e entender o SQL',
      nivel: 'medio',
      exercita: ['LogTo', 'leitura de SQL'],
      resumo:
        'Como cliente que entende um pouco, quero ver o que o sistema manda para o banco. E quero que você me explique.',
      criterios: [
        'O SQL de cada comando aparece no console',
        'Num comentário no Program.cs, explique com suas palavras o INSERT do serviço: o que é cada @p e para que serve o OUTPUT INSERTED',
        'Anote quantos comandos foram enviados para incluir as 2 peças e se foi um INSERT por peça ou um comando só',
        'Anote o tipo que o banco escolheu para o nome, o preço e o código, conferindo no SSMS',
      ],
      dica: 'O log certo é o da categoria de comandos do banco, com nível Information. Para os tipos, no SSMS abra a tabela em Columns ou use "Script Table as > CREATE To".',
    },
    {
      id: 'd2-sql-na-mao',
      titulo: 'Desafio: o mesmo relatório em SQL puro',
      nivel: 'desafio',
      exercita: ['SELECT', 'WHERE', 'ORDER BY', 'SUM'],
      resumo:
        'Quero ter certeza de que você não depende do EF para tudo. No SSMS, escreva à mão as consultas que ontem você fez com LINQ.',
      criterios: [
        'Serviços ativos do mais barato para o mais caro',
        'Peças abaixo do estoque mínimo',
        'Valor total do estoque (custo × quantidade somado)',
        'As três consultas salvas num arquivo consultas.sql na pasta do projeto',
      ],
      dica: 'SUM aceita uma expressão: SUM(ColunaA * ColunaB). Ativo é uma coluna bit: 1 é verdadeiro.',
    },
  ],
}

export const termos02: Termo[] = [
  { termo: 'Chave primária (PK)', dia: 2, definicao: 'Coluna (ou conjunto de colunas) que identifica cada linha de forma única. Nunca se repete e nunca é nula.', frontend: 'A key de um item numa lista do React, mas garantida pelo banco.' },
  { termo: 'Chave estrangeira (FK)', dia: 2, definicao: 'Coluna que guarda a chave de uma linha de outra tabela. O banco garante que ela aponte para algo que existe.', frontend: 'O autorId dentro de um livro num estado normalizado.' },
  { termo: 'Normalização', dia: 2, definicao: 'Separar os dados em tabelas para que cada fato fique guardado num lugar só.', frontend: 'Normalizar o estado da store.' },
  { termo: 'SQL', dia: 2, definicao: 'A linguagem dos bancos relacionais: SELECT, INSERT, UPDATE, DELETE, JOIN...' },
  { termo: 'CRUD', dia: 2, definicao: 'Create, Read, Update, Delete: as quatro operações básicas sobre dados.' },
  { termo: 'ORM', dia: 2, definicao: 'Object-Relational Mapper: biblioteca que traduz objetos para tabelas e LINQ para SQL. O EF Core é um ORM.', frontend: 'Prisma, TypeORM, Drizzle.' },
  { termo: 'DbContext', dia: 2, definicao: 'A classe que representa uma sessão com o banco: conhece o modelo, rastreia mudanças e grava com SaveChanges.' },
  { termo: 'DbSet', dia: 2, definicao: 'Propriedade do DbContext que representa uma tabela. É por ela que se consulta e adiciona.' },
  { termo: 'Provider', dia: 2, definicao: 'Pacote que ensina o EF Core a falar com um banco específico (SQL Server, PostgreSQL, SQLite...).' },
  { termo: 'Connection string', dia: 2, definicao: 'Texto com os dados para conectar no banco: servidor, nome do banco, forma de autenticação.' },
  { termo: 'EnsureCreated / EnsureDeleted', dia: 2, definicao: 'Criam o banco a partir do modelo / apagam o banco inteiro. Úteis para estudo e testes; substituídos por migrations em sistemas reais.' },
  { termo: 'SaveChanges', dia: 2, definicao: 'Envia ao banco, numa transação, os comandos de tudo o que o contexto anotou (inserções, alterações, exclusões).' },
  { termo: 'SQL Injection', dia: 2, definicao: 'Ataque em que texto do usuário vira parte do comando SQL. Parâmetros (@p0) evitam isso, e o EF sempre os usa.', frontend: 'O mesmo risco de usar innerHTML com texto do usuário.' },
  { termo: 'Convenção', dia: 2, definicao: 'Regra automática do EF Core (ex.: propriedade Id vira chave primária) aplicada quando você não configura nada.' },
]
