import type { Dia, Termo } from '../../../tipos.ts'
import licao from '../licoes/dia-04.md?raw'

export const dia04: Dia = {
  numero: 4,
  titulo: 'Relacionamentos e enums',
  resumo: 'Um para muitos, um para um, muitos para muitos, exclusão em cascata e status como enum.',
  assunto: 'EF Core',
  intro: [
    'Um sistema de verdade nunca tem tabelas soltas: clientes têm veículos, veículos passam por ordens de serviço, ordens de serviço têm itens. Hoje você aprende a descrever essas ligações para o EF Core.',
    'É o dia em que a OficinaPro ganha corpo. No fim, o banco vai ter o modelo quase completo do negócio, já nascendo com dados coerentes entre si.',
  ],
  estudar: [
    'Propriedade de chave estrangeira × propriedade de navegação (referência e coleção)',
    '1:N por convenção e com HasOne/WithMany/HasForeignKey',
    'Relacionamento obrigatório × opcional pelo tipo da FK',
    'Gravar um grafo de objetos (pai com filhos) num SaveChanges só',
    'OnDelete: Cascade, Restrict, SetNull, ClientSetNull e o erro de "multiple cascade paths"',
    '1:1: principal × dependente e HasForeignKey<T>',
    'N:N por convenção (skip navigations) e N:N com payload (entidade de junção e chave composta)',
    'Enums como int ou como texto com HasConversion<string>()',
  ],
  roteiro: [
    { tempo: '0h00 – 1h30', atividade: 'Ler até o 1:1. Montar Autor 1:N Livro num rascunho e ver as FKs e índices no SSMS.' },
    { tempo: '1h30 – 2h30', atividade: 'Ler N:N, enums e seed. Testar o N:N por convenção e olhar a tabela de junção criada.' },
    { tempo: '2h30 – 3h00', atividade: 'Pausa e teste rápido.' },
    { tempo: '3h00 – 6h30', atividade: 'Tarefas da OficinaPro: o modelo do negócio inteiro e um seed coerente. É o dia mais longo de modelagem.' },
  ],
  licao,
  aulas: [
    { secao: 3, aulas: '35–46', sobre: 'Funcionário, relacionamento 1:N com Departamento, FuncionarioDetalhe (1:1) e enums.' },
    { secao: 3, aulas: '50–60', sobre: 'N:N por convenção e manual (FuncionarioProjeto com HorasTrabalhadas), Cliente e seed de tudo.' },
    { secao: 7, aulas: '138–149', sobre: 'Relacionamentos com Fluent API, OnDelete e os bônus (unidirecional, chave alternativa).' },
  ],
  leituras: [
    { titulo: 'Introdução a relacionamentos', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/relationships' },
    { titulo: 'Relacionamentos um-para-muitos', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/relationships/one-to-many' },
    { titulo: 'Relacionamentos muitos-para-muitos', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/relationships/many-to-many' },
    { titulo: 'Exclusão em cascata', url: 'https://learn.microsoft.com/pt-br/ef/core/saving/cascade-delete' },
    { titulo: 'Conversões de valor (enums como texto)', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/value-conversions' },
  ],
  quiz: [
    {
      pergunta: 'Em "public Autor? Autor { get; set; }" dentro de Livro, o que vira coluna no banco?',
      opcoes: ['A propriedade Autor inteira, serializada', 'Nada: navegação não vira coluna; quem vira coluna é a FK AutorId', 'Uma coluna Autor do tipo int', 'Uma tabela nova chamada LivroAutor'],
      correta: 1,
      explicacao: 'Navegações existem só no C#. No banco, o relacionamento é representado pela chave estrangeira.',
    },
    {
      pergunta: 'O que torna um relacionamento 1:N opcional?',
      opcoes: ['Colocar ? na navegação', 'Declarar a FK como int? (aceita nulo)', 'Usar WithMany() sem lambda', 'Usar OnDelete(SetNull)'],
      correta: 1,
      explicacao: 'O tipo da FK decide: int é NOT NULL (obrigatório), int? é NULL (opcional). O ? na navegação só diz que o objeto pode não estar carregado.',
    },
    {
      pergunta: 'Num 1:1 entre Mecanico e MecanicoDetalhe, onde deve ficar a FK?',
      opcoes: ['Em Mecanico, porque é o principal', 'No dependente, MecanicoDetalhe, que não existe sem o mecânico', 'Nas duas tabelas', 'Numa tabela de junção'],
      correta: 1,
      explicacao: 'A FK fica em quem depende. O índice único nessa FK garante que cada mecânico tenha no máximo um detalhe.',
    },
    {
      pergunta: 'Quando o N:N precisa virar uma entidade de junção explícita?',
      opcoes: ['Sempre, o EF não suporta N:N automático', 'Quando a ligação tem dados próprios, como quantidade e valor', 'Quando as tabelas estão em schemas diferentes', 'Quando há mais de 100 linhas'],
      correta: 1,
      explicacao: 'Sem dados extras, duas coleções bastam e o EF cria a junção. Com payload (quantidade, valor, horas...), a junção vira classe com chave composta.',
    },
    {
      pergunta: 'O SQL Server recusou criar uma tabela com o erro "may cause cycles or multiple cascade paths". O que fazer?',
      opcoes: ['Desligar as FKs', 'Trocar um dos caminhos de exclusão em cascata por Restrict (ou NoAction)', 'Usar enums como string', 'Recriar o banco com EnsureDeleted'],
      correta: 1,
      explicacao: 'Existem dois caminhos de cascata chegando na mesma tabela. Escolha conscientemente qual relacionamento não deve apagar em cascata.',
    },
    {
      pergunta: 'Qual o risco de gravar enum como int sem números explícitos nos membros?',
      opcoes: ['Nenhum', 'Reordenar o enum muda os números, e os dados antigos passam a significar outra coisa', 'O banco não aceita int', 'Ocupa mais espaço que string'],
      correta: 1,
      explicacao: 'Sem valores explícitos, o primeiro membro é 0, o segundo 1... Inserir um membro no meio desloca todos. Dê números fixos ou grave como texto.',
    },
    {
      pergunta: 'No HasData, como ligar um livro ao autor 2?',
      opcoes: ['Autor = new Autor { Id = 2 }', 'AutorId = 2', 'Autor = autores[1]', 'Não é possível semear relacionamentos'],
      correta: 1,
      explicacao: 'O seed só aceita valores simples: use a FK. Navegações e objetos aninhados não são aceitos no HasData.',
    },
  ],
  tarefas: [
    {
      id: 'd4-clientes-veiculos',
      titulo: 'Clientes e seus veículos',
      nivel: 'medio',
      exercita: ['1:N', 'enum como texto'],
      resumo:
        'Agora a oficina precisa saber de quem é cada carro. Um cliente pode ter vários veículos; todo veículo tem um dono.',
      criterios: [
        'Cliente: nome, telefone e e-mail (o e-mail é opcional), com tamanhos adequados',
        'Veículo: placa (7 caracteres, sem Unicode), modelo, ano e tipo de combustível',
        'Tipo de combustível é um enum (Gasolina, Etanol, Flex, Diesel, Elétrico, Híbrido) gravado como TEXTO no banco',
        'Apagar um cliente que tem veículos é IMPEDIDO pelo banco',
      ],
      dica: 'O que impede a exclusão é o comportamento de OnDelete. Para gravar o enum como texto, lembre de limitar o tamanho da coluna também.',
    },
    {
      id: 'd4-mecanicos',
      titulo: 'Mecânicos e seus dados pessoais',
      nivel: 'medio',
      exercita: ['1:1', 'DateOnly', 'enum'],
      resumo:
        'Os dados pessoais dos mecânicos ficam separados do cadastro principal, porque nem todo mundo da oficina pode ver.',
      criterios: [
        'Mecânico: nome e se está ativo',
        'Detalhe do mecânico: CPF (11 caracteres, sem Unicode), especialidade (enum: Motor, Suspensão, Elétrica, Funilaria, Geral) e data de admissão (só a data, sem hora)',
        'Relacionamento 1:1 com o detalhe como dependente; apagar o mecânico apaga o detalhe',
        'No banco, o índice da FK do detalhe é único',
      ],
      dica: 'Para "só a data", existe um tipo do .NET que não carrega hora. O generic do HasForeignKey decide quem é o dependente.',
    },
    {
      id: 'd4-ordem-servico',
      titulo: 'A ordem de serviço',
      nivel: 'desafio',
      exercita: ['1:N', 'OnDelete', 'enum', 'multiple cascade paths'],
      resumo:
        'O coração da oficina. Toda OS é de um veículo e de um cliente (o dono no dia da entrada). Quero acompanhar o status e saber quando o carro entrou e saiu.',
      criterios: [
        'OS: data de entrada, data de saída (vazia até sair), status, observações (opcional, até 1000) e valor total',
        'Status é um enum gravado como texto: Aberta, EmDiagnostico, AguardandoPeca, EmExecucao, Concluida, Entregue, Cancelada',
        'Toda OS nasce com status Aberta',
        'Relacionamentos com Veículo e Cliente; nenhum dos dois pode ser apagado se tiver OS',
        'O banco é criado sem o erro de multiple cascade paths',
      ],
      dica: 'Se o SQL Server reclamar de cascata, releia a caixa "Cuidado" da lição: quantos caminhos de exclusão chegam na tabela de OS?',
    },
    {
      id: 'd4-itens',
      titulo: 'Os serviços de cada OS',
      nivel: 'desafio',
      exercita: ['N:N com payload', 'chave composta'],
      resumo:
        'Uma OS tem vários serviços, e o mesmo serviço aparece em várias OS. Para cada serviço da OS, preciso da quantidade e do valor cobrado naquele dia, porque o preço do catálogo muda.',
      criterios: [
        'Entidade de junção entre OS e Serviço com quantidade e valor unitário (2 casas)',
        'Chave primária composta pela OS e pelo serviço',
        'Apagar uma OS apaga os itens dela; apagar um serviço que já foi usado numa OS é impedido',
        'A tabela se chama OrdemServicoItens',
      ],
      dica: 'Releia o exemplo da EncomendaItem: é o mesmo formato, com outros nomes.',
    },
    {
      id: 'd4-mecanicos-os',
      titulo: 'Quem trabalhou em cada OS',
      nivel: 'medio',
      exercita: ['N:N por convenção', 'UsingEntity'],
      resumo:
        'Quero saber quais mecânicos trabalharam em cada OS. Aqui não preciso de nenhuma informação extra, só a ligação.',
      criterios: [
        'N:N entre OS e Mecânico sem classe de junção no código',
        'A tabela de junção se chama OrdemServicoMecanicos',
        'É possível adicionar um mecânico a uma OS só mexendo nas coleções',
      ],
      dica: 'Duas coleções, uma de cada lado, e um UsingEntity só para dar nome à tabela.',
    },
    {
      id: 'd4-seed',
      titulo: 'Seed coerente da oficina',
      nivel: 'desafio',
      exercita: ['HasData', 'FKs', 'coerência'],
      resumo:
        'Para os relatórios dos próximos dias, preciso de um movimento realista no banco desde o começo.',
      criterios: [
        'Pelo menos 5 clientes, 7 veículos (algum cliente com mais de um), 3 mecânicos com detalhes',
        'Entre 15 e 20 OS, em status variados, espalhadas pelos últimos 6 meses (datas fixas)',
        'Cada OS com 1 a 4 itens de serviço e pelo menos 1 mecânico',
        'O veículo e o cliente de cada OS batem (o cliente da OS é o dono do veículo)',
        'Valor total de cada OS igual à soma de quantidade × valor unitário dos itens dela',
        'O banco é criado sem erros e o console lista quantos registros há em cada tabela',
      ],
      dica: 'Monte o seed numa planilha antes de escrever o código: fica muito mais fácil manter os Ids coerentes. Para a junção sem classe, os nomes das colunas no objeto anônimo seguem o nome das coleções + Id.',
    },
  ],
}

export const termos04: Termo[] = [
  { termo: 'Propriedade de navegação', dia: 4, definicao: 'Propriedade que aponta para outra entidade (referência) ou para várias (coleção). Não vira coluna.', frontend: 'O resultado de um populate/include.' },
  { termo: '1:N (um para muitos)', dia: 4, definicao: 'Um registro do lado "um" se liga a vários do lado "muitos". A FK fica no lado muitos.' },
  { termo: '1:1 (um para um)', dia: 4, definicao: 'Cada registro se liga a no máximo um do outro lado. A FK fica no dependente, com índice único.' },
  { termo: 'N:N (muitos para muitos)', dia: 4, definicao: 'Vários de um lado se ligam a vários do outro. Sempre exige uma tabela de junção.' },
  { termo: 'Tabela de junção', dia: 4, definicao: 'Tabela que liga duas outras num N:N, guardando as duas FKs (e, às vezes, dados próprios).' },
  { termo: 'Payload', dia: 4, definicao: 'Dados que pertencem à ligação de um N:N (quantidade, valor, horas), e não a um dos lados.', frontend: 'O preço guardado no item do carrinho.' },
  { termo: 'Chave composta', dia: 4, definicao: 'Chave primária formada por mais de uma coluna. Só pela Fluent API: HasKey(x => new { x.A, x.B }).' },
  { termo: 'Principal e dependente', dia: 4, definicao: 'Num relacionamento, o principal existe sozinho; o dependente guarda a FK e depende do principal.' },
  { termo: 'OnDelete', dia: 4, definicao: 'Regra do que acontece com os filhos ao apagar o pai: Cascade, Restrict, SetNull, ClientSetNull, NoAction.' },
  { termo: 'Grafo de objetos', dia: 4, definicao: 'Um objeto com seus relacionados (pai com filhos). Adicionar o pai adiciona o grafo inteiro.', frontend: 'Um objeto aninhado com arrays dentro.' },
  { termo: 'Skip navigation', dia: 4, definicao: 'Navegação de N:N que "pula" a tabela de junção: livro.Categorias direto.' },
  { termo: 'HasConversion', dia: 4, definicao: 'Converte o valor ao gravar e ler. Com enums, HasConversion<string>() grava o nome em vez do número.' },
]
