import type { Dia, Termo } from '../../../tipos.ts'
import licao from '../licoes/dia-01.md?raw'

export const dia01: Dia = {
  numero: 1,
  titulo: 'Primeiros passos em C#',
  resumo: 'A plataforma .NET, tipos, classes, null, LINQ e async: a linguagem antes do banco.',
  assunto: 'C#',
  intro: [
    'Antes de falar com banco de dados, você precisa estar à vontade com a linguagem em que o EF Core é escrito. Hoje é só C#: tipos, classes, nulos, coleções, LINQ e async, cada um explicado do zero. Se você já programa em outra linguagem, boa parte vai soar familiar, com outro nome.',
    'O objetivo do dia é que, ao ver uma linha como "var caros = livros.Where(l => l.Preco > 30).ToList();", você leia sem esforço. É esse tipo de linha que vai aparecer o tempo todo a partir de amanhã.',
  ],
  estudar: [
    'O que são SDK, runtime e a CLI dotnet',
    'Solution, projeto, .csproj, NuGet e referência entre projetos',
    'Tipos básicos, var, e por que dinheiro é decimal',
    'Classes, propriedades, object initializer, required e construtores',
    'Nullable reference types: string × string?, aviso CS8618, ?. e ??',
    'List, Dictionary, lambdas e LINQ em memória (Where, Select, OrderBy, Sum, FirstOrDefault)',
    'Execução adiada do LINQ e async/await com Task',
  ],
  roteiro: [
    { tempo: '0h00 – 0h20', atividade: 'Conferir o ambiente (primeira tarefa do projeto) e abrir um editor ao lado do guia.' },
    { tempo: '0h20 – 2h30', atividade: 'Ler a lição até "Coleções", digitando cada exemplo num projeto de rascunho.' },
    { tempo: '2h30 – 3h00', atividade: 'Pausa. Longe da tela de verdade.' },
    { tempo: '3h00 – 4h00', atividade: 'Ler LINQ, async e o resto da lição. Fazer o teste rápido.' },
    { tempo: '4h00 – 6h00', atividade: 'Tarefas da OficinaPro: solution, entidades e o catálogo em memória com LINQ.' },
  ],
  licao,
  aulas: [
    { secao: 1, aulas: '1–12', sobre: 'Preparação do ambiente, o que é o EF Core e a estrutura de projetos do curso (Domain, EFCore, Console).' },
    { secao: 11, aulas: '217–236', sobre: 'Anexo de LINQ: sintaxe de consulta e de método, projeção, ordenação, agregação. Ótimo para reforçar o trecho de LINQ de hoje.' },
  ],
  leituras: [
    { titulo: 'Um tour pela linguagem C#', url: 'https://learn.microsoft.com/pt-br/dotnet/csharp/tour-of-csharp/' },
    { titulo: 'Visão geral da CLI do .NET', url: 'https://learn.microsoft.com/pt-br/dotnet/core/tools/' },
    { titulo: 'Tipos de referência anuláveis', url: 'https://learn.microsoft.com/pt-br/dotnet/csharp/nullable-references' },
    { titulo: 'LINQ (Language Integrated Query)', url: 'https://learn.microsoft.com/pt-br/dotnet/csharp/linq/' },
    { titulo: 'Programação assíncrona com async e await', url: 'https://learn.microsoft.com/pt-br/dotnet/csharp/asynchronous-programming/' },
  ],
  quiz: [
    {
      pergunta: 'Qual arquivo diz a versão do .NET e os pacotes que um projeto usa?',
      opcoes: ['O Program.cs', 'O .csproj de cada projeto', 'O .slnx da solution', 'O appsettings.json'],
      correta: 1,
      explicacao: 'O .csproj diz a versão do .NET, as opções de compilação e as dependências (pacotes do NuGet e outros projetos). A solution só agrupa projetos.',
    },
    {
      pergunta: 'Qual tipo usar para o preço de uma peça?',
      opcoes: ['double', 'float', 'decimal', 'int, guardando em centavos'],
      correta: 2,
      explicacao: 'decimal guarda números em base 10 e não tem os erros de arredondamento do double. É o tipo certo para dinheiro, com o sufixo m nos literais (89.90m).',
    },
    {
      pergunta: 'Com Nullable ligado, você escreve "public string Nome { get; set; }" sem valor inicial. O que acontece?',
      opcoes: [
        'Erro de compilação, o projeto não roda',
        'Aviso CS8618: a propriedade promete não ser nula, mas nasce nula',
        'Nada, string sempre começa vazia',
        'O compilador troca sozinho para string?',
      ],
      correta: 1,
      explicacao: 'É um aviso: compila, mas avisa que a promessa "nunca nulo" não está sendo cumprida. Resolve com = string.Empty, required, construtor, ou admitindo string?.',
    },
    {
      pergunta: 'O que "livros.FirstOrDefault(l => l.Id == 99)" devolve quando não existe livro com Id 99?',
      opcoes: ['Lança uma exceção', 'Um livro vazio', 'null', 'O primeiro livro da lista'],
      correta: 2,
      explicacao: 'FirstOrDefault devolve null (o "default" de uma classe) quando não acha. First lançaria exceção.',
    },
    {
      pergunta: 'Você monta "var q = lista.Where(x => x.Ativo);" e depois adiciona um item ativo na lista. O que "q.Count()" considera?',
      opcoes: [
        'Só os itens que existiam quando o Where foi escrito',
        'Todos os itens atuais, incluindo o novo, porque o Where só executa no Count',
        'Nada, dá erro porque a lista mudou',
        'Depende de ter chamado ToList antes do Add',
      ],
      correta: 1,
      explicacao: 'Execução adiada: o Where guarda a receita, e ela só roda quando alguém pede o resultado. Se tivesse chamado ToList antes do Add, aí sim o resultado ficaria "congelado".',
    },
    {
      pergunta: 'Como declarar um método assíncrono que devolve uma lista de peças?',
      opcoes: [
        'async void Carregar()',
        'async Task<List<Peca>> CarregarAsync()',
        'Task async Carregar(): List<Peca>',
        'async Promise<List<Peca>> Carregar()',
      ],
      correta: 1,
      explicacao: 'Task<T> representa um resultado que fica pronto mais tarde. O tipo de retorno vem antes do nome, e por convenção métodos assíncronos terminam em Async. async void só se usa em eventos de tela.',
    },
  ],
  tarefas: [
    {
      id: 'd1-ambiente',
      titulo: 'Preparar a máquina',
      nivel: 'facil',
      exercita: ['dotnet CLI', 'SQL Server'],
      resumo:
        'Antes de qualquer código, confirme que as ferramentas estão no lugar. Amanhã o projeto já vai falar com o SQL Server, então ele precisa estar rodando.',
      criterios: [
        '"dotnet --version" mostra uma versão 10.x',
        'O serviço "SQL Server (SQLEXPRESS)" está em execução (services.msc)',
        'Você consegue conectar em .\\SQLEXPRESS pelo SSMS ou pela extensão de SQL do VS Code, com autenticação do Windows',
        'Você tem um editor C# funcionando: Visual Studio 2026 ou VS Code com a extensão C# Dev Kit',
      ],
      dica: 'Se o serviço do SQL Express estiver parado, inicie pelo services.msc e mude o tipo de inicialização para automático. No SSMS, o nome do servidor é ".\\SQLEXPRESS" e marque "Confiar no certificado do servidor".',
    },
    {
      id: 'd1-solucao',
      titulo: 'Criar a solution OficinaPro',
      nivel: 'facil',
      exercita: ['solution', 'projetos', 'referência'],
      resumo:
        'Sou o dono da oficina e quero começar o sistema do jeito certo, separado em partes desde o primeiro dia. Por enquanto: uma biblioteca para as regras do negócio e um app console para testar.',
      criterios: [
        'Pasta OficinaPro com uma solution (.slnx) chamada OficinaPro',
        'Projeto de biblioteca OficinaPro.Domain e projeto console OficinaPro.Console, os dois dentro da solution',
        'O console referencia o Domain (e não o contrário)',
        '"dotnet build" na raiz termina com 0 avisos e 0 erros',
        'Nullable ligado nos dois projetos',
      ],
      dica: 'Releia o bloco "Faça junto" (Criando uma solution pelo terminal): são os mesmos seis comandos, trocando os nomes. Para ver as referências de um projeto, abra o .csproj dele.',
    },
    {
      id: 'd1-entidades',
      titulo: 'Modelar Serviço e Peça',
      nivel: 'medio',
      exercita: ['classes', 'propriedades', 'nullable', 'decimal'],
      resumo:
        'A oficina vende serviços (troca de óleo, alinhamento...) e peças (filtro, pastilha...). Quero as duas classes no Domain, ainda sem banco nenhum, já com os tipos certos.',
      criterios: [
        'Serviço: Id, Nome (obrigatório), Descrição (opcional), Preço base, Tempo estimado em minutos, Ativo (nasce true), Data de cadastro',
        'Peça: Id, Código (ex.: FLT-0001, obrigatório), Nome (obrigatório), Fabricante (opcional), Preço de custo, Preço de venda, Quantidade em estoque, Estoque mínimo',
        'Dinheiro com o tipo certo; opcionais com "?"; obrigatórios sem "?" e sem aviso CS8618',
        'Nomes em português, com propriedades em PascalCase',
      ],
      dica: 'Para cada propriedade, faça duas perguntas: "qual o tipo?" e "pode faltar?". Se pode faltar, leva "?". Se não pode e é texto, precisa de valor inicial ou de required.',
    },
    {
      id: 'd1-catalogo-memoria',
      titulo: 'Catálogo em memória com LINQ',
      nivel: 'medio',
      exercita: ['List', 'LINQ', 'FirstOrDefault', 'formatação pt-BR'],
      resumo:
        'Antes de pagar por banco de dados, quero ver o catálogo funcionando com dados na memória. Monte no console uma lista com pelo menos 8 serviços e 10 peças e me mostre alguns relatórios.',
      criterios: [
        'Lista dos serviços ativos, do mais barato ao mais caro, com preço em R$ no formato brasileiro (R$ 1.234,50)',
        'Lista das peças abaixo do estoque mínimo (cadastre pelo menos duas assim)',
        'Valor total do estoque: soma de preço de custo × quantidade de cada peça',
        'Busca de peça por código: mostra os dados se achar e uma mensagem amigável se não achar, sem quebrar o programa',
        'Nenhum laço for/foreach para filtrar ou somar: só LINQ (o foreach fica só para imprimir)',
      ],
      dica: 'Where filtra, OrderBy ordena, Sum soma, e o Sum aceita uma lambda que calcula o valor de cada item. Para a busca, lembre qual método devolve null em vez de lançar exceção.',
    },
    {
      id: 'd1-async',
      titulo: 'Desafio: simular uma carga lenta',
      nivel: 'desafio',
      exercita: ['async', 'Task', 'await'],
      resumo:
        'Amanhã os dados vêm do banco, e banco demora. Para treinar, transforme a criação do catálogo num método assíncrono que espera um pouco antes de devolver a lista.',
      criterios: [
        'Um método "CarregarServicosAsync" que devolve Task<List<...>> e espera 1 segundo antes de retornar',
        'O Program.cs usa await para obter a lista e mostra quanto tempo levou',
        'Os serviços e as peças são carregados ao mesmo tempo, e o tempo total fica perto de 1 segundo, não de 2',
      ],
      dica: 'Para medir o tempo, procure a classe Stopwatch. Para esperar duas Tasks ao mesmo tempo, comece as duas sem await e só depois espere as duas juntas (a classe Task tem um método que espera várias de uma vez).',
    },
  ],
}

export const termos01: Termo[] = [
  { termo: '.NET SDK', dia: 1, definicao: 'O kit de desenvolvimento do .NET: compilador do C#, runtime e a ferramenta de linha de comando dotnet.', frontend: 'Node.js + npm + tsc num pacote só.' },
  { termo: 'Solution (.slnx)', dia: 1, definicao: 'Arquivo que agrupa vários projetos. É o que se abre no Visual Studio.', frontend: 'A raiz de um monorepo com workspaces.' },
  { termo: '.csproj', dia: 1, definicao: 'Arquivo de um projeto C#: versão do .NET, opções de compilação, pacotes e referências a outros projetos.', frontend: 'package.json.' },
  { termo: 'NuGet', dia: 1, definicao: 'O repositório de pacotes do .NET. Os pacotes entram no projeto com "dotnet add package".', frontend: 'O registro do npm.' },
  { termo: 'Propriedade', dia: 1, definicao: 'Membro de uma classe com get e set, que parece um campo mas permite regras na leitura e na escrita.', frontend: 'Um getter/setter de classe do JavaScript.' },
  { termo: 'Nullable reference types', dia: 1, definicao: 'Checagem do compilador que diferencia string (nunca nulo) de string? (pode ser nulo).', frontend: 'strictNullChecks do TypeScript.' },
  { termo: 'LINQ', dia: 1, definicao: 'Conjunto de métodos para consultar coleções (Where, Select, OrderBy, Sum...). O EF Core traduz LINQ para SQL.', frontend: 'filter, map, sort, reduce, find.' },
  { termo: 'Lambda', dia: 1, definicao: 'Função anônima curta, como "l => l.Preco > 30".', frontend: 'Arrow function.' },
  { termo: 'Execução adiada', dia: 1, definicao: 'O LINQ monta a consulta e só executa quando alguém precisa do resultado (ToList, foreach, Count, First...).', frontend: 'Como um gerador (function*) que só produz valores quando você itera.' },
  { termo: 'Task', dia: 1, definicao: 'Representa um trabalho que termina no futuro. Usada com async/await.', frontend: 'Promise.' },
  { termo: 'decimal', dia: 1, definicao: 'Tipo numérico em base 10, exato para dinheiro. Literais levam o sufixo m (89.90m).' },
  { termo: 'record', dia: 1, definicao: 'Tipo feito para carregar dados, com igualdade por valor e cópia com "with".', frontend: 'Um objeto imutável copiado com spread.' },
  { termo: 'Namespace', dia: 1, definicao: 'Agrupamento lógico de classes. O "using" traz um namespace para o arquivo.', frontend: 'O caminho de um import.' },
]
