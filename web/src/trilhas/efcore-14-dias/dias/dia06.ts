import type { Dia, Termo } from '../../../tipos.ts'
import licao from '../licoes/dia-06.md?raw'

export const dia06: Dia = {
  numero: 6,
  titulo: 'Consultas II: relacionados, grupos e filtros',
  resumo: 'Include, split query, N+1, GroupBy, índices e soft delete com filtro global.',
  assunto: 'EF Core',
  intro: [
    'Ontem as consultas eram de uma tabela por vez (com uma ou outra navegação no Select). Hoje entram os relacionados: como trazer a ordem de serviço com o cliente, o veículo e os itens, sem transformar uma tela em cem consultas.',
    'Também é o dia dos relatórios de verdade (agrupados por mês, por serviço) e de duas proteções que o banco oferece: índices únicos e o filtro que esconde o que foi "excluído".',
  ],
  estudar: [
    'Por que navegações vêm nulas e as três formas de carregar: eager, explicit e lazy',
    'Include, ThenInclude e filtered include (só coleções)',
    'Explosão cartesiana e AsSplitQuery',
    'O problema N+1 e como corrigir com Include ou projeção',
    'Quando usar Include e quando usar Select',
    'GroupBy com agregações que viram GROUP BY',
    'Índices simples, compostos, únicos e filtrados',
    'Soft delete com HasQueryFilter e IgnoreQueryFilters',
  ],
  roteiro: [
    { tempo: '0h00 – 1h30', atividade: 'Ler até "Lazy loading". Testar Include e AsSplitQuery num rascunho, comparando o SQL.' },
    { tempo: '1h30 – 2h45', atividade: 'Rodar o "Veja funcionando" do N+1 e ler o resto da lição.' },
    { tempo: '2h45 – 3h15', atividade: 'Pausa e teste rápido.' },
    { tempo: '3h15 – 6h15', atividade: 'Tarefas da OficinaPro: ficha da OS, N+1, faturamento, índices e clientes inativos.' },
  ],
  licao,
  aulas: [
    { secao: 4, aulas: '81–90', sobre: 'Include, ThenInclude, filtered include, lazy loading (vídeo 29), explicit loading e o problema N+1.' },
    { secao: 4, aulas: '91–96', sobre: 'GroupBy, índices, global query filters e split queries.' },
    { secao: 7, aulas: '147–149', sobre: 'Bônus de índices: simples, compostos e únicos.' },
  ],
  leituras: [
    { titulo: 'Carregando dados relacionados', url: 'https://learn.microsoft.com/pt-br/ef/core/querying/related-data/' },
    { titulo: 'Consultas individuais × divididas (split query)', url: 'https://learn.microsoft.com/pt-br/ef/core/querying/single-split-queries' },
    { titulo: 'Operadores de consulta complexos (GroupBy, Join)', url: 'https://learn.microsoft.com/pt-br/ef/core/querying/complex-query-operators' },
    { titulo: 'Índices', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/indexes' },
    { titulo: 'Filtros de consulta global', url: 'https://learn.microsoft.com/pt-br/ef/core/querying/filters' },
  ],
  quiz: [
    {
      pergunta: 'Você buscou uma OS com db.OrdensServico.First() e ordem.Cliente veio null. Por quê?',
      opcoes: ['O seed está errado', 'O EF não carrega relacionados sem que você peça (Include, Load ou projeção)', 'Falta o virtual', 'A FK está nula'],
      correta: 1,
      explicacao: 'A FK ClienteId veio, porque é coluna da tabela. A navegação só é preenchida se você pedir o relacionado.',
    },
    {
      pergunta: 'Qual Include NÃO compila?',
      opcoes: [
        'Include(o => o.Itens.Where(i => i.Quantidade > 1))',
        'Include(o => o.Itens.OrderBy(i => i.ValorUnitario).Take(3))',
        'Include(o => o.Veiculo.Where(v => v.Ano > 2020))',
        'Include(o => o.Itens).ThenInclude(i => i.Servico)',
      ],
      correta: 2,
      explicacao: 'Veiculo é uma navegação de referência (uma OS tem um veículo). Filtered include só existe em coleções.',
    },
    {
      pergunta: 'Uma consulta faz Include de duas coleções grandes e ficou lenta, trazendo milhares de linhas repetidas. O que ajuda?',
      opcoes: ['AsNoTracking', 'AsSplitQuery', 'Trocar Include por ThenInclude', 'Mais um índice'],
      correta: 1,
      explicacao: 'É a explosão cartesiana. AsSplitQuery manda uma consulta por coleção e evita multiplicar as linhas.',
    },
    {
      pergunta: 'Um foreach sobre 200 clientes faz db.Veiculos.Where(v => v.ClienteId == c.Id).ToList() em cada volta. Quantas consultas?',
      opcoes: ['1', '2', '200', '201'],
      correta: 3,
      explicacao: 'Uma para trazer os clientes e uma por cliente dentro do laço: o N+1, sem precisar de lazy loading.',
    },
    {
      pergunta: 'Para uma tela que mostra o nome de cada cliente e quantos veículos ele tem, qual é a melhor consulta?',
      opcoes: ['Include(c => c.Veiculos) e contar na memória', 'Select(c => new { c.Nome, Qtd = c.Veiculos.Count })', 'Lazy loading', 'Explicit loading em cada cliente'],
      correta: 1,
      explicacao: 'Projeção: uma consulta, o banco conta, e nenhum veículo é carregado.',
    },
    {
      pergunta: 'Qual GroupBy vira GROUP BY no SQL?',
      opcoes: [
        'db.OrdensServico.GroupBy(o => o.Status).ToList()',
        'db.OrdensServico.GroupBy(o => o.Status).Select(g => new { g.Key, Qtd = g.Count() }).ToList()',
        'db.OrdensServico.ToList().GroupBy(o => o.Status)',
        'Nenhum: GroupBy sempre roda em memória',
      ],
      correta: 1,
      explicacao: 'Com agregação no Select, o banco devolve uma linha por grupo. Sem agregação não há GROUP BY possível; o terceiro agrupa em memória depois de trazer tudo.',
    },
    {
      pergunta: 'Com HasQueryFilter(c => c.Ativo), como "excluir" um cliente?',
      opcoes: ['db.Clientes.Remove(cliente)', 'cliente.Ativo = false e SaveChanges', 'cliente.Ativo = true e SaveChanges', 'IgnoreQueryFilters()'],
      correta: 1,
      explicacao: 'Soft delete: a linha continua no banco, marcada como inativa, e o filtro a esconde das consultas. O PDF do curso troca true por false nesse trecho.',
    },
  ],
  tarefas: [
    {
      id: 'd6-ficha-os',
      titulo: 'Ficha completa da OS',
      nivel: 'medio',
      exercita: ['Include', 'ThenInclude', 'AsSplitQuery'],
      resumo:
        'No balcão, quero digitar o número da OS e ver a ficha inteira: cliente, veículo, cada serviço com quantidade e valor, e os mecânicos que trabalharam.',
      criterios: [
        'Uma opção do menu pede o número e mostra a ficha completa, ou uma mensagem se não existir',
        'Os dados vêm com Include/ThenInclude, numa consulta montada de uma vez (nada de carregar depois)',
        'A mesma ficha com e sem AsSplitQuery: anote no NOTAS.md quantos SQLs cada versão gerou e quantas linhas a versão única devolveu',
        'O total da OS é conferido: a soma dos itens bate com o valor total gravado',
      ],
      dica: 'Itens → Serviço é um ThenInclude; Mecânicos é outro Include a partir da OS. Duas coleções no mesmo Include: é aí que o split faz diferença.',
    },
    {
      id: 'd6-n-mais-1',
      titulo: 'Provar o N+1 e corrigir',
      nivel: 'medio',
      exercita: ['N+1', 'explicit loading', 'projeção'],
      resumo:
        'Um programador antigo me entregou uma tela lenta e jurou que o código estava certo. Quero que você reproduza o erro dele e me mostre a correção.',
      criterios: [
        'Versão "lenta": lista os clientes e, num laço, carrega os veículos de cada um com explicit loading',
        'Versão com Include e versão com projeção, com o mesmo resultado na tela',
        'O console mostra quantos comandos SQL cada versão enviou',
        'Em NOTAS.md: qual das três você usaria nessa tela e por quê',
      ],
      dica: 'Para contar os comandos, o LogTo aceita qualquer função que receba uma string: você pode escrever a sua, que incrementa um contador além de imprimir.',
    },
    {
      id: 'd6-faturamento',
      titulo: 'Faturamento por mês e por serviço',
      nivel: 'desafio',
      exercita: ['GroupBy', 'Sum', 'Count'],
      resumo:
        'Preciso de dois relatórios para o contador: quanto a oficina faturou em cada mês, e quanto cada serviço rendeu.',
      criterios: [
        'Por mês (ano e mês): quantidade de OS entregues e soma dos valores, do mês mais antigo para o mais recente',
        'Por serviço: nome, quantas vezes foi feito (soma das quantidades) e o total faturado com ele, do que mais rendeu para o que menos rendeu',
        'Os dois relatórios aparecem com GROUP BY no SQL (mostre o log)',
        'Valores em R$ no formato brasileiro',
      ],
      dica: 'O relatório por serviço parte dos itens da OS, não das OS. Agrupe os itens pelo serviço e some quantidade × valor unitário.',
    },
    {
      id: 'd6-indices',
      titulo: 'Placa e CPF únicos',
      nivel: 'facil',
      exercita: ['HasIndex', 'IsUnique', 'DbUpdateException'],
      resumo:
        'Já aconteceu de cadastrarem o mesmo carro duas vezes. Não quero que isso seja possível, e quero que a busca por nome seja rápida.',
      criterios: [
        'Índice único na placa do veículo e no CPF do mecânico',
        'Índice (não único) no nome do cliente',
        'Uma opção do menu tenta cadastrar um veículo com placa repetida e mostra uma mensagem amigável',
        'Os índices aparecem no SSMS, dentro da tabela, em Indexes',
      ],
      dica: 'A mensagem amigável vem de um try/catch em volta do SaveChanges. Mostre algo para o usuário e a mensagem técnica num tom mais discreto.',
    },
    {
      id: 'd6-soft-delete',
      titulo: 'Clientes inativos',
      nivel: 'desafio',
      exercita: ['HasQueryFilter', 'IgnoreQueryFilters'],
      resumo:
        'Cliente nunca é apagado: tem histórico de OS. Quero "desativar" um cliente, que ele suma das buscas do dia a dia, mas que o administrador ainda veja todos.',
      criterios: [
        'Cliente tem Ativo; todos nascem ativos',
        'Filtro global que esconde os inativos de todas as consultas',
        'Opção "desativar cliente" e uma listagem de administrador que mostra todos, indicando quem está inativo',
        'Em NOTAS.md: o que aconteceu com as OS do cliente desativado nas suas consultas com Include, e o que o log avisou sobre isso',
      ],
      dica: 'Releia a caixa sobre filtro em entidade obrigatória: a OS tem uma navegação obrigatória para Cliente. O aviso aparece quando o modelo é montado.',
    },
  ],
}

export const termos06: Termo[] = [
  { termo: 'Eager loading', dia: 6, definicao: 'Carregar os relacionados junto com a consulta principal, com Include/ThenInclude.' },
  { termo: 'Explicit loading', dia: 6, definicao: 'Carregar os relacionados depois, sob comando: Entry(x).Collection(...).Load().' },
  { termo: 'Lazy loading', dia: 6, definicao: 'Carregamento automático ao acessar a navegação. Exige proxies e navegações virtual; desligado por padrão.' },
  { termo: 'Problema N+1', dia: 6, definicao: '1 consulta para a lista + 1 para cada item, geralmente por consulta dentro de laço.', frontend: 'Um fetch dentro de um map, um para cada item da lista.' },
  { termo: 'Filtered include', dia: 6, definicao: 'Include de coleção com Where/OrderBy/Skip/Take para trazer só parte dela.' },
  { termo: 'Explosão cartesiana', dia: 6, definicao: 'Multiplicação de linhas quando várias coleções são unidas no mesmo SQL.' },
  { termo: 'Split query', dia: 6, definicao: 'Dividir uma consulta com Include em vários SQLs (AsSplitQuery) para evitar a explosão cartesiana.' },
  { termo: 'GROUP BY', dia: 6, definicao: 'Agrupamento no SQL. No LINQ, GroupBy seguido de Select com agregações.' },
  { termo: 'Índice', dia: 6, definicao: 'Estrutura ordenada que acelera buscas numa coluna. Se único, impede valores repetidos.', frontend: 'Um Map indexado por id em vez de um array.find.' },
  { termo: 'Soft delete', dia: 6, definicao: 'Exclusão lógica: marcar o registro como inativo em vez de apagar a linha.' },
  { termo: 'Global query filter', dia: 6, definicao: 'Filtro aplicado automaticamente a toda consulta de uma entidade (HasQueryFilter).' },
  { termo: 'Proxy', dia: 6, definicao: 'Classe gerada em tempo de execução que herda da sua e intercepta propriedades virtual.', frontend: 'O Proxy do JavaScript.' },
]
