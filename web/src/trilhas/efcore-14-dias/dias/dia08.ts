import type { Dia, Termo } from '../../../tipos.ts'
import licao from '../licoes/dia-08.md?raw'

export const dia08: Dia = {
  numero: 8,
  titulo: 'Migrations: o banco com histórico',
  resumo: 'dotnet-ef, add/update/remove, snapshot, renomeações, SQL na migration, configurações separadas e produção.',
  assunto: 'EF Core',
  intro: [
    'Até hoje o banco da OficinaPro foi descartável: apagado e recriado a cada execução. Isso acaba agora. A partir de hoje, cada mudança no modelo vira uma migration, um passo versionado que leva o banco de um estado para o outro sem perder dados.',
    'É um dia mais de ferramenta do que de código. Você vai rodar muitos comandos no terminal e, principalmente, aprender a ler o que eles geram antes de aplicar. Fecha também a primeira metade do plano, a de EF Core puro.',
  ],
  estudar: [
    'Por que EnsureCreated não serve para um banco com dados',
    'A ferramenta dotnet-ef, o pacote Design e os parâmetros -p e -s',
    'migrations add, os três arquivos gerados, Up e Down',
    'database update, migrations list e a __EFMigrationsHistory',
    'O snapshot e por que ele nunca é editado à mão',
    'Voltar atrás: remove, update para uma migration anterior',
    'Renomeação que vira perda de dados e o RenameColumn',
    'SQL dentro da migration, seed, IEntityTypeConfiguration e produção (script idempotente, bundle)',
  ],
  roteiro: [
    { tempo: '0h00 – 1h00', atividade: 'Ler até "Aplicando no banco" e instalar a ferramenta (primeira tarefa).' },
    { tempo: '1h00 – 2h30', atividade: 'Ler até o fim, com um projeto de rascunho: criar, aplicar, remover e renomear de propósito.' },
    { tempo: '2h30 – 3h00', atividade: 'Pausa e teste rápido.' },
    { tempo: '3h00 – 6h00', atividade: 'Tarefas da OficinaPro: migrar o projeto, organizar configurações e evoluir o modelo.' },
  ],
  licao,
  aulas: [
    { secao: 6, aulas: '117–126', sobre: 'Teoria de migrations, instalação da ferramenta, add/update/remove, arquivos gerados e seed (PDFs 10 e 16).' },
    { secao: 6, aulas: '127–132', sobre: 'Alterando migrations, SQL à mão, IEntityTypeConfiguration e scaffold (PDF 20 e projeto 21).' },
    { secao: 6, aulas: '133–137', sobre: 'Migração para produção: script idempotente, bundle e roteiro de implantação (PDF 24) e o questionário.' },
  ],
  leituras: [
    { titulo: 'Visão geral de migrations', url: 'https://learn.microsoft.com/pt-br/ef/core/managing-schemas/migrations/' },
    { titulo: 'Gerenciando migrations (renomeações, SQL à mão)', url: 'https://learn.microsoft.com/pt-br/ef/core/managing-schemas/migrations/managing' },
    { titulo: 'Aplicando migrations (script, bundle, Migrate)', url: 'https://learn.microsoft.com/pt-br/ef/core/managing-schemas/migrations/applying' },
    { titulo: 'Referência da ferramenta dotnet ef', url: 'https://learn.microsoft.com/pt-br/ef/core/cli/dotnet' },
    { titulo: 'Agrupando configurações (IEntityTypeConfiguration)', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/#grouping-configuration' },
  ],
  quiz: [
    {
      pergunta: 'O banco já existe com dados e você adicionou uma propriedade. O que o EnsureCreated faz?',
      opcoes: ['Adiciona a coluna', 'Nada: só age se o banco não existir', 'Recria a tabela', 'Lança uma exceção pedindo migration'],
      correta: 1,
      explicacao: 'EnsureCreated não compara o modelo com o banco. Se o banco existe, ele não faz nada, e a coluna nova não aparece.',
    },
    {
      pergunta: 'Com o DbContext no projeto Data e o programa no Console, qual é o -s do comando?',
      opcoes: ['Data', 'Console', 'Domain', 'Nenhum, é opcional sempre'],
      correta: 1,
      explicacao: '-s é o projeto de inicialização, que a ferramenta compila e executa. -p é onde estão o contexto e as migrations.',
    },
    {
      pergunta: 'Como o EF descobre o que mudou desde a última migration?',
      opcoes: ['Consultando o esquema do banco', 'Comparando o modelo atual com o snapshot', 'Lendo o git', 'Pela __EFMigrationsHistory'],
      correta: 1,
      explicacao: 'A migration nova é a diferença entre o modelo atual e o snapshot. O banco não é consultado nesse momento.',
    },
    {
      pergunta: 'Você renomeou Peca.Fabricante para Peca.Marca. O que a migration gerada faz por padrão?',
      opcoes: ['RenameColumn', 'DropColumn de Fabricante e AddColumn de Marca, perdendo os dados', 'Nada', 'Dá erro de compilação'],
      correta: 1,
      explicacao: 'O EF não distingue renomear de apagar e criar. Ele avisa sobre possível perda de dados; troque por RenameColumn.',
    },
    {
      pergunta: 'Uma migration já foi aplicada no banco do seu colega. Como corrigir um erro nela?',
      opcoes: ['migrations remove', 'Editar o arquivo e rodar update', 'Criar uma nova migration que corrige', 'Apagar a linha da __EFMigrationsHistory'],
      correta: 2,
      explicacao: 'História publicada não se reescreve. Uma migration nova leva todos os bancos para o estado certo.',
    },
    {
      pergunta: 'O que significa um script de migration idempotente?',
      opcoes: ['Que roda mais rápido', 'Que pode ser executado várias vezes com o mesmo resultado, pulando o que já foi aplicado', 'Que não tem Down', 'Que não precisa de transação'],
      correta: 1,
      explicacao: 'Cada bloco confere a __EFMigrationsHistory antes de rodar. Serve para bancos em qualquer ponto da história.',
    },
    {
      pergunta: 'Depois de mover toda a Fluent API para classes IEntityTypeConfiguration, uma migration de teste deve sair...',
      opcoes: ['Com todas as tabelas recriadas', 'Vazia', 'Com os índices recriados', 'Com erro'],
      correta: 1,
      explicacao: 'Organizar o código não muda o modelo. Uma migration vazia prova que nada se perdeu.',
    },
  ],
  tarefas: [
    {
      id: 'd8-ferramenta',
      titulo: 'Ferramentas no lugar',
      nivel: 'facil',
      exercita: ['dotnet-ef', 'pacote Design', '-p e -s'],
      resumo: 'Antes de mexer no banco, quero a ferramenta instalada na versão certa e o projeto preparado.',
      criterios: [
        'dotnet ef --version mostra a versão 10',
        'O projeto de inicialização tem o pacote Microsoft.EntityFrameworkCore.Design',
        'dotnet ef dbcontext info, rodado da pasta da solução, mostra o contexto da OficinaPro, o provedor e o banco',
        'Os comandos que você vai usar estão anotados em NOTAS.md, prontos para copiar',
      ],
      dica: 'Se o dbcontext info reclamar que não consegue criar o contexto, confira se o -s aponta para o projeto que tem o pacote Design.',
    },
    {
      id: 'd8-inicial',
      titulo: 'Adeus, EnsureCreated',
      nivel: 'medio',
      exercita: ['migrations add', 'database update', '__EFMigrationsHistory'],
      resumo:
        'O banco nunca mais é apagado ao rodar o programa. Quero o esquema atual inteiro numa primeira migration, com o seed junto.',
      criterios: [
        'O código não chama mais EnsureDeleted nem EnsureCreated',
        'O banco antigo foi apagado uma última vez, e uma migration Inicial cria tudo (tabelas, índices, seed)',
        'Você leu a migration e anotou em NOTAS.md uma coisa que ela faz e que você não esperava',
        'A __EFMigrationsHistory tem uma linha; abrir uma OS, fechar o programa e rodar de novo: a OS continua lá',
      ],
      dica: 'Para apagar o banco uma última vez, a ferramenta tem um comando database drop. O SSMS também serve.',
    },
    {
      id: 'd8-organizar',
      titulo: 'Uma configuração por entidade',
      nivel: 'medio',
      exercita: ['IEntityTypeConfiguration', 'ApplyConfigurationsFromAssembly'],
      resumo:
        'O OnModelCreating virou uma parede. Quero cada entidade com a própria classe de configuração, numa pasta, e o contexto enxuto.',
      criterios: [
        'Uma classe de configuração por entidade configurada via Fluent API, numa pasta própria do projeto Data',
        'O OnModelCreating fica com o mínimo: a aplicação das configurações (e o que for do contexto inteiro, como o schema padrão)',
        'Uma migration de teste depois da reorganização sai vazia; ela é removida em seguida',
        'O Serviço continua só com Data Annotations, como pedi no dia 3',
      ],
      dica: 'Se a migration de teste não sair vazia, leia o que ela gerou: é exatamente a configuração que se perdeu no caminho.',
    },
    {
      id: 'd8-km',
      titulo: 'Quilometragem dos veículos',
      nivel: 'desafio',
      exercita: ['AddColumn', 'migrationBuilder.Sql', 'dados existentes'],
      resumo:
        'Preciso registrar a quilometragem. O veículo guarda a km atual (obrigatória) e a OS guarda a km na entrada. Os carros que já estão cadastrados não podem ficar com zero.',
      criterios: [
        'Veículo ganha km atual, obrigatória; OS ganha km de entrada, opcional (as OS antigas não têm essa informação)',
        'Na mesma migration, os veículos existentes recebem uma estimativa: 12.000 km por ano de idade do carro',
        'O Down desfaz tudo e funciona: volte o banco para a migration anterior e depois avance de novo',
        'Abrir uma OS passa a pedir a km atual e atualiza a do veículo; km menor que a registrada é recusada',
      ],
      dica: 'A estimativa é um UPDATE com uma conta sobre o ano. Pense no ano atual em SQL, sem deixar um número fixo no código.',
    },
    {
      id: 'd8-renomear',
      titulo: 'Fabricante vira Marca',
      nivel: 'medio',
      exercita: ['RenameColumn', 'aviso de perda de dados'],
      resumo:
        'Na oficina todo mundo fala "marca" da peça, não "fabricante". Quero o nome trocado no código e no banco, sem perder nenhuma marca cadastrada.',
      criterios: [
        'A propriedade e a coluna passam a se chamar Marca',
        'A migration não apaga dados: as marcas das peças continuam lá depois do update',
        'Em NOTAS.md: a migration como foi gerada, o aviso que apareceu e como ficou depois da sua correção',
      ],
      dica: 'Gere, leia antes de aplicar, e só aplique quando a migration fizer o que você quer.',
    },
    {
      id: 'd8-producao',
      titulo: 'Pacote para o servidor',
      nivel: 'facil',
      exercita: ['script --idempotent', 'migrations list'],
      resumo:
        'Um dia isso vai para um servidor que não é o seu computador. Quero ver o que seria entregue ao responsável pelo banco.',
      criterios: [
        'Um script SQL idempotente com todas as migrations, salvo na pasta do projeto (fora do build)',
        'Em NOTAS.md: como o script evita aplicar a mesma migration duas vezes (cite o trecho)',
        'A lista de migrations no estado atual, sem nenhuma pendente',
      ],
      dica: 'Abra o script e procure pela __EFMigrationsHistory: está tudo ali.',
    },
  ],
}

export const termos08: Termo[] = [
  { termo: 'Migration', dia: 8, definicao: 'Arquivo C# com uma mudança de esquema (Up) e o modo de desfazê-la (Down).', frontend: 'Um commit do banco; no Prisma, a pasta prisma/migrations.' },
  { termo: 'dotnet-ef', dia: 8, definicao: 'Ferramenta de linha de comando do EF Core para migrations, scaffold e informações do contexto.' },
  { termo: '__EFMigrationsHistory', dia: 8, definicao: 'Tabela que registra quais migrations já foram aplicadas naquele banco.' },
  { termo: 'Model snapshot', dia: 8, definicao: 'Foto do modelo após a última migration, usada para calcular a próxima. Não se edita à mão.' },
  { termo: 'Up / Down', dia: 8, definicao: 'Métodos da migration: aplicar e desfazer a mudança.' },
  { termo: 'Projeto de inicialização (-s)', dia: 8, definicao: 'O projeto que a ferramenta compila e executa para obter o DbContext.' },
  { termo: 'Script idempotente', dia: 8, definicao: 'Script SQL que pode rodar várias vezes: cada migration confere o histórico antes de aplicar.' },
  { termo: 'Migration bundle', dia: 8, definicao: 'Executável que aplica as migrations pendentes num banco informado.' },
  { termo: 'IEntityTypeConfiguration', dia: 8, definicao: 'Interface para colocar a Fluent API de uma entidade numa classe própria.' },
  { termo: 'Code-First / Database-First', dia: 8, definicao: 'O código gera o banco (migrations) ou o banco gera o código (scaffold).' },
  { termo: 'Data migration', dia: 8, definicao: 'Ajuste nos dados existentes feito dentro de uma migration, geralmente com migrationBuilder.Sql.' },
]
