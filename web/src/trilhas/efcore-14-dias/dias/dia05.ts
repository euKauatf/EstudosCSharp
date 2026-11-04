import type { Dia, Termo } from '../../../tipos.ts'
import licao from '../licoes/dia-05.md?raw'

export const dia05: Dia = {
  numero: 5,
  titulo: 'Consultas I: LINQ que vira SQL',
  resumo: 'IQueryable, execução adiada, filtros, ordenação, projeção, paginação e AsNoTracking.',
  assunto: 'EF Core',
  intro: [
    'Gravar é a parte fácil. A maior parte do tempo de um sistema é gasta lendo dados, e é nas consultas que um sistema fica rápido ou lento.',
    'Hoje você aprende a pensar como o EF Core: o que vira SQL, o que roda na memória, quando a consulta realmente executa, e como trazer só o que a tela precisa. A OficinaPro ganha o primeiro menu de relatórios.',
  ],
  estudar: [
    'O caminho de uma consulta: montagem, tradução, execução, materialização, rastreamento',
    'IQueryable × IEnumerable e a fronteira do ToList',
    'Quando a consulta executa e as armadilhas de executar duas vezes ou com o contexto descartado',
    'Where com operadores, Contains/StartsWith, navegações e filtros opcionais',
    'Parâmetros e SQL Injection',
    'OrderBy/ThenBy, Select para tipos anônimos e DTOs',
    'First, Single, Any, Count, Sum, Max e o caso da tabela vazia',
    'Skip/Take com OrderBy, métodos de extensão, genéricos e AsNoTracking',
  ],
  roteiro: [
    { tempo: '0h00 – 1h30', atividade: 'Ler até "Filtrando com Where" e rodar o "Veja funcionando". Comparar o SQL do filtro antes e depois do ToList.' },
    { tempo: '1h30 – 2h45', atividade: 'Ler até o fim, sempre com ToQueryString ligado num rascunho.' },
    { tempo: '2h45 – 3h15', atividade: 'Pausa e teste rápido.' },
    { tempo: '3h15 – 6h15', atividade: 'Tarefas da OficinaPro: o menu de relatórios no console.' },
  ],
  licao,
  aulas: [
    { secao: 4, aulas: '61–70', sobre: 'Pipeline da consulta, log do SQL, execução adiada, Where e injeção de SQL.' },
    { secao: 4, aulas: '71–80', sobre: 'Ordenação, paginação, AsNoTracking, AsNoTrackingWithIdentityResolution e projeção com Select.' },
    { secao: 11, aulas: '217–236', sobre: 'Anexo de LINQ: operadores de elemento, agregação, particionamento (Skip/Take) e projeção.' },
  ],
  leituras: [
    { titulo: 'Consultando dados', url: 'https://learn.microsoft.com/pt-br/ef/core/querying/' },
    { titulo: 'Como as consultas funcionam', url: 'https://learn.microsoft.com/pt-br/ef/core/querying/how-query-works' },
    { titulo: 'Avaliação no cliente × no servidor', url: 'https://learn.microsoft.com/pt-br/ef/core/querying/client-eval' },
    { titulo: 'Paginação', url: 'https://learn.microsoft.com/pt-br/ef/core/querying/pagination' },
    { titulo: 'Consultas com e sem rastreamento', url: 'https://learn.microsoft.com/pt-br/ef/core/querying/tracking' },
  ],
  quiz: [
    {
      pergunta: 'Qual destas consultas traz a tabela de peças inteira para a memória?',
      opcoes: [
        'db.Pecas.Where(p => p.Preco > 10).ToList()',
        'db.Pecas.ToList().Where(p => p.Preco > 10).ToList()',
        'db.Pecas.Count(p => p.Preco > 10)',
        'db.Pecas.Any(p => p.Preco > 10)',
      ],
      correta: 1,
      explicacao: 'O ToList antes do Where executa um SELECT sem WHERE. O filtro depois dele é LINQ em memória sobre a tabela inteira.',
    },
    {
      pergunta: 'Em que momento "var q = db.Clientes.Where(c => c.Nome.Contains(\"a\"));" vai ao banco?',
      opcoes: ['Na própria linha do Where', 'Quando alguém executar q (ToList, Count, foreach...)', 'Quando o contexto for descartado', 'Nunca, porque falta o Select'],
      correta: 1,
      explicacao: 'Where só monta a consulta. A execução é adiada até alguém precisar do resultado.',
    },
    {
      pergunta: 'Para filtrar livros pelo nome do autor, preciso de Include?',
      opcoes: ['Sim, sempre que usar uma navegação', 'Não: navegação dentro do Where vira JOIN automaticamente', 'Só se o relacionamento for opcional', 'Sim, senão Autor é null e dá exceção'],
      correta: 1,
      explicacao: 'O Include serve para trazer o relacionado no resultado. Para filtrar ou projetar, o EF gera o JOIN sozinho.',
    },
    {
      pergunta: 'O que há de errado em .OrderBy(x => x.Status).OrderBy(x => x.Data)?',
      opcoes: ['Nada', 'O segundo OrderBy descarta o primeiro; para desempatar, use ThenBy', 'Não compila', 'O SQL fica com dois ORDER BY'],
      correta: 1,
      explicacao: 'OrderBy sempre recomeça a ordenação. ThenBy é o que acrescenta um critério de desempate.',
    },
    {
      pergunta: 'Por que Skip/Take precisa de OrderBy?',
      opcoes: ['Porque o SQL Server exige ORDER BY no OFFSET e, sem ordem, as páginas não são estáveis', 'Por desempenho', 'Porque o EF não traduz Skip sem OrderBy', 'Não precisa'],
      correta: 0,
      explicacao: 'Um banco não garante ordem sem ORDER BY. Sem ela, um registro pode aparecer em duas páginas ou em nenhuma.',
    },
    {
      pergunta: 'Qual é a melhor forma de saber se existe alguma OS aberta?',
      opcoes: ['db.OrdensServico.Count(o => o.Aberta) > 0', 'db.OrdensServico.Any(o => o.Aberta)', 'db.OrdensServico.ToList().Any(o => o.Aberta)', 'db.OrdensServico.First(o => o.Aberta) != null'],
      correta: 1,
      explicacao: 'Any vira EXISTS: o banco para no primeiro que encontra. Count conta todos; ToList traz tudo; First lança exceção se não houver nenhuma.',
    },
    {
      pergunta: 'Quando usar AsNoTracking?',
      opcoes: ['Sempre', 'Em consultas só de leitura, que não vão ser alteradas e salvas', 'Só com Include', 'Só em consultas com mais de mil linhas'],
      correta: 1,
      explicacao: 'Rastrear custa memória e processamento e só serve para detectar mudanças no SaveChanges. Se não vai salvar, não rastreie.',
    },
  ],
  tarefas: [
    {
      id: 'd5-menu',
      titulo: 'Menu de relatórios no console',
      nivel: 'facil',
      exercita: ['Console.ReadLine', 'switch', 'laço'],
      resumo:
        'Chega de um programa que roda tudo de uma vez. Quero um menu: escolho um número, vejo o relatório, volto ao menu, até escolher sair.',
      criterios: [
        'O banco é recriado uma vez ao iniciar e depois aparece o menu',
        'Cada relatório das próximas tarefas é uma opção do menu',
        'Opção inválida mostra uma mensagem e volta ao menu, sem quebrar',
        'Cada relatório usa o próprio contexto, criado e descartado dentro dele',
      ],
      dica: 'Um while com uma variável de controle, Console.ReadLine para ler a opção e um switch para escolher. Cada opção pode chamar um método separado.',
    },
    {
      id: 'd5-buscas',
      titulo: 'Busca de cliente e de veículo',
      nivel: 'medio',
      exercita: ['Contains', 'navegação no Where', 'Select'],
      resumo:
        'No balcão, o atendente digita parte do nome do cliente ou a placa do carro. Quero achar rápido.',
      criterios: [
        'Busca de cliente por parte do nome, ordenada por nome, mostrando quantos veículos cada um tem',
        'Busca de veículo pela placa exata, mostrando modelo, ano e o nome do dono',
        'Nenhuma das buscas usa Include: só projeção',
        'Mostra o SQL de cada busca e o parâmetro aparece no lugar do texto digitado',
      ],
      dica: 'A contagem de veículos e o nome do dono podem vir dentro do Select, usando as navegações. Veja no SQL o que o EF gerou para isso.',
    },
    {
      id: 'd5-os-filtros',
      titulo: 'OS por status e período',
      nivel: 'medio',
      exercita: ['filtros opcionais', 'OrderBy/ThenBy'],
      resumo:
        'Quero filtrar as ordens de serviço por status, por período de entrada, pelos dois ou por nenhum.',
      criterios: [
        'O usuário pode deixar status e datas em branco; só os filtros preenchidos entram no SQL',
        'Ordenadas da entrada mais recente para a mais antiga e, no empate, pelo número da OS',
        'Um único SQL por consulta, com o WHERE refletindo só os filtros usados (mostre o SQL)',
      ],
      dica: 'Comece com um IQueryable e vá acrescentando Where dentro de ifs. Para ler o status digitado, procure Enum.TryParse.',
    },
    {
      id: 'd5-paginacao',
      titulo: 'Clientes paginados com um método genérico',
      nivel: 'desafio',
      exercita: ['Skip/Take', 'método de extensão', 'genéricos'],
      resumo:
        'A lista de clientes vai crescer. Quero ver de 3 em 3, escolhendo a página. E quero que a paginação sirva para qualquer listagem do sistema, não só clientes.',
      criterios: [
        'Um método de extensão genérico Paginar<T> que recebe a página e o tamanho e devolve um IQueryable<T>',
        'Paginar valida página e tamanho (página menor que 1 vira 1, por exemplo)',
        'A listagem de clientes usa Paginar, ordenada por nome, e mostra "página X de Y"',
        'O SQL mostra OFFSET/FETCH, provando que a paginação acontece no banco',
      ],
      dica: 'Releia "Métodos de extensão" e troque Livro por T. Para o "de Y", você precisa do total, que é outra consulta (barata) antes da paginação.',
    },
    {
      id: 'd5-resumo-os',
      titulo: 'Resumo de OS com DTO',
      nivel: 'medio',
      exercita: ['record', 'Select', 'AsNoTracking'],
      resumo:
        'Para a tela principal da oficina, quero uma lista enxuta das OS em aberto, sem trazer o banco inteiro.',
      criterios: [
        'Um record OrdemServicoResumo com número, data de entrada, placa, nome do cliente, status, quantidade de itens e valor total',
        'A consulta projeta direto para o record (sem carregar entidades)',
        'Só OS que não estão Entregue nem Cancelada',
        'Explique num comentário por que AsNoTracking não faz diferença nessa consulta',
      ],
      dica: 'A quantidade de itens é um Count na coleção de itens, dentro do Select. Releia o que a lição diz sobre projeção e rastreamento.',
    },
    {
      id: 'd5-painel',
      titulo: 'Painel com números',
      nivel: 'medio',
      exercita: ['Count', 'Sum', 'Max', 'Any'],
      resumo: 'Quero abrir o sistema de manhã e ver os números da oficina.',
      criterios: [
        'Quantidade de OS abertas (qualquer status antes de Concluída)',
        'Faturamento: soma do valor das OS entregues',
        'Ticket médio das OS entregues',
        'Serviço mais caro do catálogo (nome e preço) e se existe alguma peça com estoque zerado',
        'Funciona mesmo com o banco sem nenhuma OS entregue (teste comentando o seed)',
      ],
      dica: 'O último critério é sobre Max e Average em conjunto vazio. Releia o trecho sobre converter para o tipo que aceita nulo.',
    },
  ],
}

export const termos05: Termo[] = [
  { termo: 'IQueryable', dia: 5, definicao: 'Consulta ainda não executada que o EF traduz para SQL. Tudo o que é encadeado nele vai para o banco.' },
  { termo: 'IEnumerable', dia: 5, definicao: 'Sequência percorrida em memória. LINQ sobre ela roda no C#, não no banco.' },
  { termo: 'Expression tree', dia: 5, definicao: 'Representação de uma lambda como dados, que o EF percorre para gerar SQL.', frontend: 'Como o JSX vira uma descrição (createElement) interpretada depois.' },
  { termo: 'Materialização', dia: 5, definicao: 'Transformar as linhas devolvidas pelo banco em objetos C#.' },
  { termo: 'ToQueryString', dia: 5, definicao: 'Devolve o SQL que uma consulta geraria, sem executá-la.' },
  { termo: 'Projeção', dia: 5, definicao: 'Escolher, com Select, só as colunas e campos calculados de que a tela precisa.' },
  { termo: 'DTO', dia: 5, definicao: 'Data Transfer Object: tipo simples que carrega dados entre partes do sistema, sem regras nem rastreamento.', frontend: 'O tipo da resposta da API.' },
  { termo: 'Tipo anônimo', dia: 5, definicao: 'Objeto criado com new { ... } sem classe declarada. Útil dentro de um método.', frontend: 'Um objeto literal, mas tipado.' },
  { termo: 'Paginação', dia: 5, definicao: 'Trazer os dados em páginas com Skip/Take (OFFSET/FETCH), sempre com ordenação.' },
  { termo: 'Método de extensão', dia: 5, definicao: 'Método static com this no primeiro parâmetro, que parece pertencer a um tipo que você não escreveu.', frontend: 'Como acrescentar um método ao prototype, mas sem mexer no tipo original.' },
  { termo: 'Genéricos', dia: 5, definicao: 'Código escrito para um tipo T definido por quem usa: List<T>, DbSet<T>, Paginar<T>.', frontend: 'Generics do TypeScript.' },
  { termo: 'AsNoTracking', dia: 5, definicao: 'Consulta sem rastreamento: mais leve, para dados que só serão lidos.' },
  { termo: 'Collation', dia: 5, definicao: 'Configuração do banco que define como textos são comparados e ordenados (maiúsculas, acentos).' },
]
