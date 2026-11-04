import type { Dia, Termo } from '../../../tipos.ts'
import licao from '../licoes/dia-13.md?raw'

export const dia13: Dia = {
  numero: 13,
  titulo: 'Transações, concorrência e recursos do banco',
  resumo: 'Transações explícitas, lost update, concorrência otimista com RowVersion e 409, sequências e colunas calculadas.',
  assunto: 'EF Core',
  intro: [
    'Com a API e a tela do balcão, a OficinaPro deixou de ter um usuário só. Hoje você descobre o que pode dar errado quando duas pessoas mexem na mesma OS ao mesmo tempo, e como o EF Core resolve isso sem travar ninguém.',
    'O dia fecha com dois recursos do SQL Server que o EF Core sabe usar: sequências, para o número da OS deixar de ser o Id, e colunas calculadas, para o banco cuidar de contas que nunca podem estar erradas.',
  ],
  estudar: [
    'Transação implícita × explícita; quando um SaveChanges não basta',
    'Rollback automático com await using',
    'O lost update e por que transações não o resolvem',
    'Concorrência pessimista × otimista',
    'RowVersion, o WHERE com a versão e a DbUpdateConcurrencyException',
    'Estratégias de conflito e o 409 na API',
    'A versão que viaja no DTO e o OriginalValue',
    'Sequências (HasSequence) e colunas calculadas (HasComputedColumnSql)',
  ],
  roteiro: [
    { tempo: '0h00 – 1h15', atividade: 'Ler até "Concorrência otimista" e rodar o "Veja funcionando".' },
    { tempo: '1h15 – 2h30', atividade: 'Ler até o fim. Num rascunho, provocar um DbUpdateConcurrencyException com dois contextos.' },
    { tempo: '2h30 – 3h00', atividade: 'Pausa e teste rápido.' },
    { tempo: '3h00 – 6h30', atividade: 'Tarefas da OficinaPro: RowVersion de ponta a ponta, número da OS, subtotal e transação.' },
  ],
  licao,
  aulas: [
    { secao: 9, aulas: '170–178', sobre: 'Funções escalares e de tabela, sequências e colunas calculadas (projetos 3, 6 e 12).' },
    { secao: 9, aulas: '179–190', sobre: 'Transações explícitas, concorrência otimista por campo e por linha, tratamento da exceção e concorrência pessimista (projetos 14 a 29).' },
    { secao: 10, aulas: '197–205', sobre: 'O PUT do JcmSoft.API com RowVersion no DTO, OriginalValue e Conflict() (409).' },
  ],
  leituras: [
    { titulo: 'Usando transações', url: 'https://learn.microsoft.com/pt-br/ef/core/saving/transactions' },
    { titulo: 'Tratamento de conflitos de concorrência', url: 'https://learn.microsoft.com/pt-br/ef/core/saving/concurrency' },
    { titulo: 'Sequências', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/sequences' },
    { titulo: 'Valores gerados e colunas calculadas', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/generated-properties' },
    { titulo: 'rowversion no SQL Server', url: 'https://learn.microsoft.com/pt-br/sql/t-sql/data-types/rowversion-transact-sql' },
  ],
  quiz: [
    {
      pergunta: 'Num await using var tx = ...BeginTransactionAsync(), uma exceção acontece antes do CommitAsync. O que acontece com o que já foi salvo?',
      opcoes: ['Fica gravado', 'É desfeito: a transação é descartada sem commit', 'Fica pendente até o próximo SaveChanges', 'Depende do provedor'],
      correta: 1,
      explicacao: 'Descartar uma transação sem commit é rollback. O using garante isso mesmo com exceção.',
    },
    {
      pergunta: 'Por que uma transação não evita o lost update entre a Ana e o Bruno?',
      opcoes: [
        'Porque transações não funcionam com API',
        'Porque cada um salvou numa transação própria e válida; o problema é o tempo entre ler e salvar',
        'Porque faltou o Commit',
        'Ela evita, sim',
      ],
      correta: 1,
      explicacao: 'O dado ficou velho na tela, fora de qualquer transação. É preciso conferir, ao salvar, se ele mudou.',
    },
    {
      pergunta: 'Com RowVersion, o UPDATE do Bruno afeta 0 linhas. O que o EF faz?',
      opcoes: ['Nada', 'Tenta de novo', 'Lança DbUpdateConcurrencyException e não grava nada', 'Faz um INSERT'],
      correta: 2,
      explicacao: 'Esperava 1 linha, afetou 0: a versão mudou desde a leitura. Conflito detectado.',
    },
    {
      pergunta: 'Na API, o PUT busca a OS de novo antes de alterar. Sem mais nada, a conferência de versão funciona?',
      opcoes: [
        'Sim, sempre',
        'Não: a versão lida no PUT é a atual. É preciso usar como OriginalValue a versão que o cliente viu',
        'Só com AsNoTracking',
        'Só com transação explícita',
      ],
      correta: 1,
      explicacao: 'A versão tem que viajar até a tela do cliente e voltar. É ela que vai no WHERE.',
    },
    {
      pergunta: 'Qual status HTTP para um conflito de concorrência?',
      opcoes: ['400', '404', '409 Conflict', '500'],
      correta: 2,
      explicacao: 'O 409 diz que o pedido conflita com o estado atual do recurso. O cliente deve recarregar.',
    },
    {
      pergunta: 'Uma encomenda pegou o número 1043 da sequência e a transação foi desfeita. O próximo número será...',
      opcoes: ['1043', '1044', '1042', 'Depende do Id'],
      correta: 1,
      explicacao: 'Sequências não devolvem números. Garantem unicidade e ordem, não ausência de buracos.',
    },
    {
      pergunta: 'Por que o total da OS não pode ser uma coluna calculada da tabela de OS?',
      opcoes: ['Porque é decimal', 'Porque depende de várias linhas de outra tabela (os itens), e coluna calculada só vê a própria linha', 'Porque teria que ser stored', 'Pode, sem problema'],
      correta: 1,
      explicacao: 'O subtotal do item pode (quantidade × valor, na mesma linha). O total, não.',
    },
  ],
  tarefas: [
    {
      id: 'd13-rowversion',
      titulo: 'Ninguém atropela ninguém',
      nivel: 'desafio',
      exercita: ['RowVersion', 'OriginalValue', '409'],
      resumo:
        'Já aconteceu de verdade: o balcão cancelou uma OS e a oficina concluiu em seguida, sem ninguém ver. Quero que o sistema perceba e avise.',
      criterios: [
        'A OS ganha controle de versão por linha (com migration)',
        'A ficha da OS na API inclui a versão; a alteração de status exige a versão que o cliente viu',
        'Se a OS mudou desde que o cliente a viu, a resposta é 409 em ProblemDetails, com uma mensagem para o usuário',
        'A Aplicação e a API não conhecem DbUpdateConcurrencyException: a Infraestrutura traduz para uma exceção da Aplicação',
        'A tela do balcão mostra o aviso e oferece recarregar a OS',
      ],
      dica: 'Quem pode definir o OriginalValue é quem tem acesso ao Entry: a Infraestrutura. Pense num método de repositório que já busca a OS "na versão que o cliente viu".',
    },
    {
      id: 'd13-prova-conflito',
      titulo: 'Prove o conflito',
      nivel: 'medio',
      exercita: ['dois contextos', 'arquivo .http'],
      resumo: 'Quero ver o conflito acontecendo, do jeito da terça-feira da Ana e do Bruno, e quero ver que nada foi gravado.',
      criterios: [
        'No arquivo .http: um GET da OS, dois PATCH com a mesma versão; o segundo recebe 409',
        'Na tela do balcão: duas janelas (ou dois consoles) abertas na mesma OS reproduzem o conflito',
        'Em NOTAS.md: o SQL do UPDATE que falhou (do log) e o estado da OS no banco depois do conflito',
      ],
      dica: 'A versão no JSON é uma string em base64. Copie exatamente como veio no GET.',
    },
    {
      id: 'd13-numero-os',
      titulo: 'Número da OS de verdade',
      nivel: 'medio',
      exercita: ['HasSequence', 'HasDefaultValueSql'],
      resumo:
        'O número impresso na OS não pode ser o Id do banco. Quero numeração própria começando em 1000, e as OS antigas também precisam de número.',
      criterios: [
        'Uma sequência no schema da oficina, começando em 1000',
        'A OS ganha um número gerado pelo banco, único, que ninguém atribui pelo código',
        'As OS que já existem recebem números da sequência, sem repetir',
        'O balcão (API e tela) passa a mostrar e buscar pelo número; o Id continua sendo a chave interna',
      ],
      dica: 'Um índice único no número garante que nada repita, mesmo que alguém insira pelo SSMS.',
    },
    {
      id: 'd13-subtotal',
      titulo: 'Subtotal calculado pelo banco',
      nivel: 'facil',
      exercita: ['HasComputedColumnSql', 'stored'],
      resumo: 'O subtotal de cada item nunca pode estar errado. Quero que o próprio banco calcule.',
      criterios: [
        'O item da OS ganha um subtotal (quantidade × valor unitário) calculado e persistido pelo banco',
        'O código não atribui o subtotal em lugar nenhum; depois de salvar, o valor aparece no objeto',
        'A ficha da OS mostra o subtotal de cada item',
        'Em NOTAS.md: por que o total da OS não virou coluna calculada',
      ],
      dica: 'Confira no SSMS como a coluna aparece na tabela.',
    },
    {
      id: 'd13-transacao',
      titulo: 'Reajuste com histórico',
      nivel: 'desafio',
      exercita: ['transação explícita', 'ExecuteUpdate + SaveChanges', 'rollback'],
      resumo:
        'O reajuste de preços do dia 7 precisa deixar registro: quem pediu, quando, qual percentual e quantos serviços. Ou acontece tudo, ou nada.',
      criterios: [
        'Uma tabela de histórico de reajustes (com migration)',
        'O reajuste em massa e o registro no histórico acontecem numa mesma transação explícita',
        'A Aplicação pede a transação sem conhecer o EF (pela unidade de trabalho)',
        'Prova do rollback: force uma exceção entre as duas etapas e mostre que os preços não mudaram',
        'Endpoint na API para reajustar e para listar o histórico',
      ],
      dica: 'Releia a lição do dia 7: o ExecuteUpdate não participa do SaveChanges, mas participa de uma transação aberta no contexto.',
    },
  ],
}

export const termos13: Termo[] = [
  { termo: 'Transação explícita', dia: 13, definicao: 'BeginTransaction/Commit em volta de vários comandos; sem commit, tudo é desfeito.' },
  { termo: 'Rollback', dia: 13, definicao: 'Desfazer tudo o que a transação fez.' },
  { termo: 'Lost update', dia: 13, definicao: 'Dois usuários alteram o mesmo dado a partir da mesma leitura; a gravação do primeiro some.' },
  { termo: 'Concorrência otimista', dia: 13, definicao: 'Não trava; confere ao salvar se o dado mudou desde a leitura.' },
  { termo: 'Concorrência pessimista', dia: 13, definicao: 'Trava a linha ao ler, e os outros esperam. No SQL Server, dicas como UPDLOCK.' },
  { termo: 'RowVersion', dia: 13, definicao: 'Coluna que o SQL Server muda a cada UPDATE; usada como token de concorrência por linha.' },
  { termo: 'Token de concorrência', dia: 13, definicao: 'Propriedade cujo valor original entra no WHERE do UPDATE/DELETE.' },
  { termo: 'DbUpdateConcurrencyException', dia: 13, definicao: 'Lançada quando um UPDATE/DELETE com token afeta 0 linhas.' },
  { termo: '409 Conflict', dia: 13, definicao: 'Status HTTP para um pedido que conflita com o estado atual do recurso.' },
  { termo: 'ETag / If-Match', dia: 13, definicao: 'Mecanismo padrão do HTTP para concorrência otimista via cabeçalhos.', frontend: 'A mesma ideia da versão no DTO, só que nos headers.' },
  { termo: 'Sequência', dia: 13, definicao: 'Objeto do banco que gera números únicos e crescentes, independente de tabela. Pode ter buracos.' },
  { termo: 'Coluna calculada', dia: 13, definicao: 'Coluna cujo valor o banco calcula a partir de outras da mesma linha; persistida ou não.' },
]
