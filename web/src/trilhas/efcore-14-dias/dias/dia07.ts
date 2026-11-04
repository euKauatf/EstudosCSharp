import type { Dia, Termo } from '../../../tipos.ts'
import licao from '../licoes/dia-07.md?raw'

export const dia07: Dia = {
  numero: 7,
  titulo: 'Rastreamento e persistência',
  resumo: 'ChangeTracker, estados, SaveChanges por dentro, conectado × desconectado, ExecuteUpdate e Async.',
  assunto: 'EF Core',
  intro: [
    'Até aqui você gravou dados confiando que o EF Core "sabia" o que fazer. Hoje você abre a caixa: como o contexto anota cada entidade, como descobre o que mudou e como transforma essas anotações em INSERT, UPDATE e DELETE.',
    'É também o dia em que aparece o cenário desconectado, o de toda API: o objeto chega como JSON, sem histórico, e você precisa contar ao EF o que aconteceu. A OficinaPro ganha a abertura e o andamento das ordens de serviço.',
  ],
  estudar: [
    'O ChangeTracker e os cinco estados de uma entidade',
    'Como o DetectChanges compara a foto com os valores atuais',
    'O que o SaveChanges faz por dentro: ordem, transação, chaves geradas, retorno',
    'Add de grafos, Find × First × Single, Remove e o delete com stub',
    'Cenário conectado × desconectado: Update, Attach + IsModified, Entry.State',
    'O padrão buscar, aplicar e salvar, e o erro de identity resolution',
    'ExecuteUpdate e ExecuteDelete, com as limitações',
    'Versões Async, uma operação por vez, e o tempo de vida do contexto',
  ],
  roteiro: [
    { tempo: '0h00 – 1h15', atividade: 'Ler até "SaveChanges por dentro" e rodar o "Veja funcionando". Testar Entry e DebugView num rascunho.' },
    { tempo: '1h15 – 2h45', atividade: 'Ler até o fim. Reproduzir o erro "another instance with the same key" de propósito.' },
    { tempo: '2h45 – 3h15', atividade: 'Pausa e teste rápido.' },
    { tempo: '3h15 – 6h30', atividade: 'Tarefas da OficinaPro: abrir OS, andamento, simulação de API, reajuste em massa e menu async.' },
  ],
  licao,
  aulas: [
    { secao: 5, aulas: '97–104', sobre: 'Teoria do rastreamento: ChangeTracker, estados, Entry, SaveChanges e a transação implícita (PDF 4).' },
    { secao: 5, aulas: '105–110', sobre: 'Update, Attach e Entry.State no cenário desconectado; métodos CRUD (PDFs 11 e 14, com o erro de First × Single).' },
    { secao: 5, aulas: '111–116', sobre: 'Múltiplas entidades, UpdateRange, ExecuteUpdate/ExecuteDelete e o questionário (PDFs 21, 26 e 27).' },
  ],
  leituras: [
    { titulo: 'Controle de alterações no EF Core', url: 'https://learn.microsoft.com/pt-br/ef/core/change-tracking/' },
    { titulo: 'Estados de entidade e Entry', url: 'https://learn.microsoft.com/pt-br/ef/core/change-tracking/explicit-tracking' },
    { titulo: 'Salvando dados', url: 'https://learn.microsoft.com/pt-br/ef/core/saving/basic' },
    { titulo: 'Entidades desconectadas', url: 'https://learn.microsoft.com/pt-br/ef/core/saving/disconnected-entities' },
    { titulo: 'ExecuteUpdate e ExecuteDelete', url: 'https://learn.microsoft.com/pt-br/ef/core/saving/execute-insert-update-delete' },
  ],
  quiz: [
    {
      pergunta: 'Você criou um Livro com new, preencheu tudo e chamou SaveChanges. Nada foi gravado. Por quê?',
      opcoes: ['Falta o Id', 'O objeto está Detached: o contexto não sabe que ele existe', 'Faltou chamar Update', 'SaveChanges só grava em transação explícita'],
      correta: 1,
      explicacao: 'Criar um objeto não avisa o contexto. Sem Add (ou Attach/Update), ele não está no ChangeTracker e o SaveChanges o ignora.',
    },
    {
      pergunta: 'No cenário conectado, você buscou um cliente, mudou o telefone e chamou db.Update(cliente) antes do SaveChanges. Qual o efeito?',
      opcoes: [
        'Nenhum: era o necessário',
        'O UPDATE passa a incluir todas as colunas, não só o telefone',
        'Dá erro de identity resolution',
        'O cliente é duplicado',
      ],
      correta: 1,
      explicacao: 'A entidade já estava rastreada; o DetectChanges bastava. Update marca todas as propriedades como modificadas.',
    },
    {
      pergunta: 'O que acontece com o estado de uma entidade Deleted depois de um SaveChanges bem-sucedido?',
      opcoes: ['Continua Deleted', 'Vira Unchanged', 'Vira Detached', 'Vira Added'],
      correta: 2,
      explicacao: 'A linha não existe mais no banco, então o contexto esquece o objeto: Detached.',
    },
    {
      pergunta: 'Um PUT recebe { "id": 3, "telefone": "2199..." } (sem o nome) e chama db.Update(cliente). O que acontece com o nome?',
      opcoes: ['Fica como estava', 'É gravado vazio ou nulo, porque Update manda todas as colunas', 'O EF busca o nome no banco antes', 'O SaveChanges ignora propriedades nulas'],
      correta: 1,
      explicacao: 'Update não sabe o que mudou e grava todas as propriedades do objeto, inclusive as que vieram vazias. Use Attach + IsModified ou buscar, aplicar e salvar.',
    },
    {
      pergunta: 'Depois de db.Servicos.Where(...).ExecuteUpdate(...), um serviço que já estava carregado na memória mostra...',
      opcoes: ['O valor novo, porque o EF sincroniza', 'O valor antigo: ExecuteUpdate passa por fora do ChangeTracker', 'null', 'Uma exceção ao ser acessado'],
      correta: 1,
      explicacao: 'ExecuteUpdate vai direto ao banco. Entidades rastreadas não são atualizadas; recarregue ou use um contexto novo.',
    },
    {
      pergunta: 'Qual afirmação sobre SaveChanges está correta?',
      opcoes: [
        'Ele executa os comandos na ordem em que você chamou Add/Remove',
        'Se um dos comandos falhar, os anteriores já ficaram gravados',
        'Ele roda todos os comandos numa transação: ou todos são aplicados, ou nenhum',
        'Ele sempre retorna 1',
      ],
      correta: 2,
      explicacao: 'O EF ordena os comandos pelas dependências, envolve tudo numa transação e retorna o número de linhas afetadas.',
    },
    {
      pergunta: 'Por que este código falha? var t1 = db.Os.ToListAsync(); var t2 = db.Clientes.ToListAsync(); await Task.WhenAll(t1, t2);',
      opcoes: ['ToListAsync não existe', 'O mesmo DbContext não aceita duas operações ao mesmo tempo', 'Falta ConfigureAwait', 'Task.WhenAll não funciona com EF'],
      correta: 1,
      explicacao: 'DbContext não é thread-safe. Faça await de uma consulta antes de iniciar a outra, ou use um contexto para cada.',
    },
  ],
  tarefas: [
    {
      id: 'd7-abrir-os',
      titulo: 'Abrir uma ordem de serviço',
      nivel: 'medio',
      exercita: ['Add de grafo', 'SaveChanges', 'chave gerada'],
      resumo:
        'Hoje a OS só existe no seed. Quero abrir uma OS pelo menu: escolher o veículo, os serviços com quantidade e o mecânico, e receber o número dela na hora.',
      criterios: [
        'O menu pede a placa, mostra o veículo e o dono, e recusa placa inexistente',
        'Permite adicionar um ou mais serviços com quantidade; o valor unitário é o preço do catálogo naquele momento',
        'Permite escolher pelo menos um mecânico ativo',
        'A OS nasce Aberta, com data de entrada agora e valor total calculado, e tudo é gravado com um único SaveChanges',
        'Logo depois de salvar, o console mostra o número (Id) da nova OS e o log mostra os INSERTs numa mesma transação',
      ],
      dica: 'Monte o objeto inteiro (OS com itens e mecânicos) antes de salvar. Os mecânicos e serviços já existem: para eles, use o que veio do banco, não objetos novos.',
    },
    {
      id: 'd7-andamento',
      titulo: 'Andamento da OS',
      nivel: 'medio',
      exercita: ['cenário conectado', 'DetectChanges', 'regras de estado'],
      resumo:
        'O mecânico precisa mudar o status da OS conforme o serviço anda. E tem regra: OS entregue ou cancelada não muda mais.',
      criterios: [
        'Opção "mudar status": pede o número da OS e o novo status',
        'OS Entregue ou Cancelada não pode mudar de status (mensagem clara)',
        'Ao passar para Entregue, a data de saída é preenchida com agora',
        'O UPDATE do log contém só as colunas que mudaram (sem chamar Update)',
        'Antes de salvar, o console mostra o estado da OS e quais propriedades estão modificadas',
      ],
      dica: 'Entry(...).Properties tem cada propriedade com IsModified, OriginalValue e CurrentValue.',
    },
    {
      id: 'd7-desconectado',
      titulo: 'Ensaio da API: o cliente que chega como JSON',
      nivel: 'desafio',
      exercita: ['Update', 'Attach', 'IsModified', 'identity resolution'],
      resumo:
        'Daqui a uns dias isso vira uma API. Quero que você ensaie agora: um contexto lê o cliente, ele é "editado na tela", e outro contexto salva.',
      criterios: [
        'Um contexto lê um cliente sem rastreamento e é descartado; o programa altera o telefone desse objeto',
        'Três versões do salvamento, cada uma com um contexto novo: Update, Attach + IsModified, e buscar-aplicar-salvar',
        'Uma quarta versão simula um JSON incompleto (só Id e telefone) com Update, e mostra o que aconteceu com o nome',
        'Reproduza de propósito o erro "another instance with the same key value" e explique a causa',
        'Em NOTAS.md: o SQL de cada versão e qual você usaria no PUT da API, com o motivo',
      ],
      dica: 'Para o JSON incompleto, crie um objeto Cliente só com Id e telefone. E prepare um jeito de restaurar o nome depois do teste.',
    },
    {
      id: 'd7-reajuste',
      titulo: 'Reajuste de preços e limpeza',
      nivel: 'medio',
      exercita: ['ExecuteUpdate', 'ExecuteDelete'],
      resumo:
        'Todo começo de ano eu reajusto os preços do catálogo. E quero limpar OS canceladas antigas, que só ocupam espaço.',
      criterios: [
        'Opção "reajustar": pede um percentual e reajusta todos os serviços com um único comando UPDATE, sem carregar os serviços',
        'O console mostra quantos serviços foram reajustados',
        'Opção "limpar canceladas": apaga, com um único comando, as OS canceladas com entrada há mais de 6 meses, junto com seus itens',
        'Em NOTAS.md: um serviço carregado antes do reajuste mostra o preço antigo ou o novo? Por quê?',
      ],
      dica: 'Se a limpeza falhar por causa dos itens, pense em quem apaga os filhos quando o EF não carrega nada: a regra está na FK.',
    },
    {
      id: 'd7-async',
      titulo: 'Menu assíncrono',
      nivel: 'facil',
      exercita: ['async/await', 'ToListAsync', 'SaveChangesAsync'],
      resumo:
        'Já que vai virar API, quero o console usando as versões assíncronas desde agora, e cada opção do menu com o próprio contexto.',
      criterios: [
        'O Main é assíncrono e todas as idas ao banco usam a versão Async',
        'Nenhuma chamada usa .Result ou .Wait()',
        'Cada opção do menu cria e descarta o próprio contexto',
        'Tudo que já funcionava continua funcionando',
      ],
      dica: 'O C# aceita static async Task Main. Os métodos de consulta Async ficam no namespace Microsoft.EntityFrameworkCore.',
    },
  ],
}

export const termos07: Termo[] = [
  { termo: 'ChangeTracker', dia: 7, definicao: 'Componente do DbContext que anota cada entidade conhecida e o estado dela.', frontend: 'O dirtyFields do react-hook-form, para objetos do banco.' },
  { termo: 'EntityState', dia: 7, definicao: 'Estado de uma entidade no contexto: Detached, Unchanged, Added, Modified ou Deleted.' },
  { termo: 'DetectChanges', dia: 7, definicao: 'Comparação entre os valores atuais e a foto original para descobrir o que mudou. Roda sozinho no SaveChanges.' },
  { termo: 'Snapshot', dia: 7, definicao: 'Cópia dos valores originais tirada quando a entidade passa a ser rastreada.' },
  { termo: 'Cenário conectado', dia: 7, definicao: 'O mesmo contexto lê e salva a entidade, então sabe o que mudou.' },
  { termo: 'Cenário desconectado', dia: 7, definicao: 'A entidade chega a um contexto que não a conhece (ex.: JSON numa API) e o estado precisa ser informado.' },
  { termo: 'Attach', dia: 7, definicao: 'Passa a rastrear um objeto como Unchanged, assumindo que ele existe no banco do jeito que está.' },
  { termo: 'Stub', dia: 7, definicao: 'Objeto só com a chave, usado para apagar ou ligar sem buscar a entidade inteira.' },
  { termo: 'Identity resolution', dia: 7, definicao: 'Garantia de que cada linha corresponde a um só objeto no contexto. Dois objetos com a mesma chave geram erro.' },
  { termo: 'Overposting', dia: 7, definicao: 'O cliente envia (ou omite) campos que não deveria, e eles acabam gravados. Evite copiando só o que pode mudar.' },
  { termo: 'ExecuteUpdate / ExecuteDelete', dia: 7, definicao: 'Um único UPDATE/DELETE direto no banco, sem carregar entidades e sem SaveChanges.' },
  { termo: 'Transação implícita', dia: 7, definicao: 'A transação que o SaveChanges abre sozinho: todos os comandos são aplicados, ou nenhum.' },
]
