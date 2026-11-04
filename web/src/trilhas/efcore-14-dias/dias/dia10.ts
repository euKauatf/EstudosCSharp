import type { Dia, Termo } from '../../../tipos.ts'
import licao from '../licoes/dia-10.md?raw'

export const dia10: Dia = {
  numero: 10,
  titulo: 'Clean Architecture II: casos de uso, DTOs e testes',
  resumo: 'Unit of Work, DTOs com record, mapeamento manual, consultas direto para DTO e os primeiros testes com xUnit.',
  assunto: 'Clean Architecture',
  intro: [
    'Ontem a OficinaPro ganhou camadas. Hoje ela ganha contratos claros: cada caso de uso recebe um DTO, devolve um DTO e confirma tudo numa única unidade de trabalho. É o formato que a API de amanhã vai simplesmente expor.',
    'E é o dia dos testes automatizados. Pela primeira vez, você vai conferir as regras da oficina sem abrir o console: uma centena de verificações em segundos, a cada mudança.',
  ],
  estudar: [
    'Unit of Work: um SalvarAsync para a operação inteira',
    'DbContext como UoW e repositório: as duas escolas',
    'Por que evitar o repositório genérico',
    'DTOs de entrada e saída com record',
    'Mapeamento manual com métodos de extensão',
    'Consultas que devolvem DTOs direto (CQRS leve)',
    'xUnit: Fact, Theory, Assert e o roteiro AAA',
    'Testando domínio e casos de uso com fakes',
  ],
  roteiro: [
    { tempo: '0h00 – 1h30', atividade: 'Ler até "Organizando a Aplicação". Refazer o EmprestimoServico do rascunho com UoW e DTOs.' },
    { tempo: '1h30 – 2h30', atividade: 'Ler a parte de testes criando o projeto xUnit de rascunho junto.' },
    { tempo: '2h30 – 3h00', atividade: 'Pausa e teste rápido.' },
    { tempo: '3h00 – 6h30', atividade: 'Tarefas da OficinaPro: UoW, DTOs, consultas e a bateria de testes.' },
  ],
  licao,
  aulas: [
    { secao: 10, aulas: '196–203', sobre: 'Os projetos de Web API e MVC do curso usam DTOs/ViewModels na fronteira; observe como as entidades são convertidas antes de chegar à tela.' },
  ],
  leituras: [
    { titulo: 'Repositório e Unit of Work com EF Core', url: 'https://learn.microsoft.com/pt-br/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/infrastructure-persistence-layer-design' },
    { titulo: 'CQRS simplificado', url: 'https://learn.microsoft.com/pt-br/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/apply-simplified-microservice-cqrs-ddd-patterns' },
    { titulo: 'Records no C#', url: 'https://learn.microsoft.com/pt-br/dotnet/csharp/fundamentals/types/records' },
    { titulo: 'Testes de unidade com xUnit no .NET', url: 'https://learn.microsoft.com/pt-br/dotnet/core/testing/unit-testing-csharp-with-xunit' },
    { titulo: 'Boas práticas de testes de unidade', url: 'https://learn.microsoft.com/pt-br/dotnet/core/testing/unit-testing-best-practices' },
    { titulo: 'Escolhendo uma estratégia de testes com EF Core', url: 'https://learn.microsoft.com/pt-br/ef/core/testing/choosing-a-testing-strategy' },
  ],
  quiz: [
    {
      pergunta: 'Um caso de uso altera uma OS e um veículo. Com Unit of Work, quantas vezes ele chama SalvarAsync?',
      opcoes: ['Nenhuma: os repositórios salvam', 'Uma, no fim, pela unidade de trabalho', 'Duas, uma por repositório', 'Depende do número de tabelas'],
      correta: 1,
      explicacao: 'A unidade de trabalho confirma tudo numa única transação. Os repositórios só buscam e adicionam.',
    },
    {
      pergunta: 'Qual é o principal problema de devolver a entidade OrdemServico para a API?',
      opcoes: [
        'Entidades não podem virar JSON',
        'Ela expõe navegações e detalhes internos, pode gerar ciclos e amarra o contrato da API ao modelo do banco',
        'É mais lento que um DTO',
        'O EF não permite',
      ],
      correta: 1,
      explicacao: 'O DTO é um contrato estável, feito para aquela tela. A entidade pode mudar por dentro sem quebrar quem consome a API.',
    },
    {
      pergunta: 'Por que o mapeamento manual é preferível a um mapeador automático por nome?',
      opcoes: ['É mais rápido de escrever', 'Uma propriedade renomeada quebra a compilação em vez de sumir em silêncio', 'Mapeadores não funcionam com records', 'Não há diferença'],
      correta: 1,
      explicacao: 'O compilador vira o seu aliado. No automático, o erro só aparece como um campo vazio na tela.',
    },
    {
      pergunta: 'Para a listagem de OS do balcão (só leitura), o que é mais adequado?',
      opcoes: [
        'Carregar as entidades ricas com Include e mapear para DTO',
        'Um serviço de consultas que projeta direto para DTO',
        'Devolver as entidades',
        'Usar o repositório genérico ObterTodos',
      ],
      correta: 1,
      explicacao: 'Leitura não tem regra para proteger. Projeção traz só as colunas e não rastreia nada.',
    },
    {
      pergunta: 'No roteiro AAA de um teste, o que é o "Act"?',
      opcoes: ['Montar os objetos', 'Executar a ação que está sendo testada', 'Conferir o resultado', 'Limpar o banco'],
      correta: 1,
      explicacao: 'Arrange prepara, Act executa, Assert confere.',
    },
    {
      pergunta: 'Qual atributo do xUnit roda o mesmo teste com vários valores?',
      opcoes: ['[Fact]', '[Theory] com [InlineData]', '[TestCase]', '[Repeat]'],
      correta: 1,
      explicacao: 'Cada InlineData vira uma execução do método com aqueles argumentos.',
    },
    {
      pergunta: 'Por que é possível testar o caso de uso sem banco?',
      opcoes: [
        'Porque o xUnit cria um banco sozinho',
        'Porque ele depende de interfaces, e o teste entrega implementações falsas',
        'Porque casos de uso não acessam dados',
        'Não é possível',
      ],
      correta: 1,
      explicacao: 'É o dividendo da inversão de dependência do dia 9: quem decide a implementação é quem monta, e no teste quem monta é você.',
    },
  ],
  tarefas: [
    {
      id: 'd10-uow',
      titulo: 'Uma unidade de trabalho',
      nivel: 'facil',
      exercita: ['Unit of Work', 'DI'],
      resumo: 'Não quero repositório salvando sozinho. Cada operação da oficina grava tudo de uma vez, num ponto só.',
      criterios: [
        'Interface de unidade de trabalho na Aplicação e implementação na Infraestrutura, registrada no contêiner',
        'Nenhum repositório tem método de salvar',
        'Cada caso de uso salva uma única vez, no fim',
      ],
      dica: 'O tempo de vida do registro importa: ela precisa do mesmo contexto que os repositórios.',
    },
    {
      id: 'd10-dtos',
      titulo: 'Contratos de entrada e saída',
      nivel: 'medio',
      exercita: ['record', 'DTO', 'mapeamento manual'],
      resumo:
        'Amanhã esses casos de uso viram endpoints. Quero que já entrem e saiam no formato que a API vai expor, sem nenhuma entidade atravessando a fronteira.',
      criterios: [
        'Abrir OS recebe um DTO (placa, km, itens com serviço e quantidade, mecânicos) e devolve um DTO com número, cliente, veículo, itens e total',
        'Mudar status recebe o número e o novo status e devolve o status atual e a data de saída, se houver',
        'Nenhum caso de uso devolve entidade; os mapeamentos são manuais',
        'Os DTOs ficam junto da funcionalidade a que pertencem, não numa pasta genérica',
      ],
      dica: 'Uma pergunta para cada DTO de saída: "o balconista precisa ver isso?". Se não, fica de fora.',
    },
    {
      id: 'd10-consultas',
      titulo: 'Consultas do balcão',
      nivel: 'medio',
      exercita: ['projeção', 'CQRS leve', 'AsNoTracking'],
      resumo:
        'Os relatórios dos dias 5 e 6 ainda estão no menu, falando direto com o contexto. Quero que eles também passem pela Aplicação, sem carregar entidades.',
      criterios: [
        'Uma interface de consultas na Aplicação com a ficha da OS, a lista de OS por status e o faturamento mensal',
        'A implementação projeta direto para DTOs; nada de entidade rica carregada para ser convertida depois',
        'O menu não usa mais o contexto em nenhuma opção',
        'Em NOTAS.md: compare o SQL da ficha da OS de hoje com a do dia 6',
      ],
      dica: 'Os DTOs da ficha podem ter listas dentro (os itens). Projeção aninhada funciona.',
    },
    {
      id: 'd10-testes-dominio',
      titulo: 'Testes das regras da OS',
      nivel: 'desafio',
      exercita: ['xUnit', 'Fact', 'Theory', 'Assert.Throws'],
      resumo:
        'Quero dormir tranquilo. Toda regra da OS que você criou ontem precisa de um teste que prove que ela funciona.',
      criterios: [
        'Um projeto de testes na solução, referenciando só Domínio e Aplicação',
        'Testes para cada transição de status permitida e para as proibidas mais importantes (use Theory onde couber)',
        'Testes para: total recalculado ao adicionar itens, item recusado em OS concluída, data de saída ao entregar, km de entrada inválida',
        'Nomes de teste que descrevem o comportamento numa frase',
        'dotnet test passa inteiro; em NOTAS.md, quantos testes e quanto tempo levaram',
      ],
      dica: 'Uma pequena função de apoio no teste, que cria uma OS já num status qualquer, evita repetir os mesmos passos em todos os testes.',
    },
    {
      id: 'd10-testes-caso-de-uso',
      titulo: 'Testes do abrir OS',
      nivel: 'desafio',
      exercita: ['fakes', 'Assert.ThrowsAsync', 'async'],
      resumo:
        'Além da OS, quero o caso de uso de abertura testado: o que acontece quando a placa não existe, quando o mecânico está inativo, e se nesses casos nada é gravado.',
      criterios: [
        'Fakes escritos à mão para os repositórios e a unidade de trabalho que o caso de uso usa',
        'Testes para placa inexistente, serviço inexistente e mecânico inativo, conferindo que nada foi salvo',
        'Teste do caminho feliz conferindo que salvou uma vez e que o DTO devolvido tem o total certo',
        'Nenhum teste usa banco de dados',
      ],
      dica: 'Se um fake ficar difícil de escrever, a interface provavelmente tem métodos demais. É um bom sinal para simplificar o contrato.',
    },
  ],
}

export const termos10: Termo[] = [
  { termo: 'Unit of Work', dia: 10, definicao: 'Conjunto de mudanças de uma operação, confirmado de uma vez, numa transação.', frontend: 'O "Enviar" de um formulário de várias etapas.' },
  { termo: 'DTO', dia: 10, definicao: 'Objeto só de dados que atravessa uma fronteira (caso de uso, API), feito sob medida para aquela conversa.', frontend: 'O tipo TypeScript da resposta da API.' },
  { termo: 'record', dia: 10, definicao: 'Tipo do C# para dados: construtor, propriedades init e comparação por valor numa linha.' },
  { termo: 'Mapeamento', dia: 10, definicao: 'Conversão entre entidade e DTO. Manual com métodos de extensão, ou com bibliotecas como Mapster.' },
  { termo: 'Caso de uso', dia: 10, definicao: 'Uma operação do sistema, em passos, coordenando domínio e repositórios. Mora na Aplicação.' },
  { termo: 'CQRS', dia: 10, definicao: 'Separar escrita (comandos, pelo domínio) de leitura (consultas, direto para DTOs).' },
  { termo: 'Repositório genérico', dia: 10, definicao: 'IRepositorio<T> com CRUD para todas as entidades. Tende a ObterTodos e a métodos sem sentido para o negócio.' },
  { termo: 'xUnit', dia: 10, definicao: 'Framework de testes mais usado no .NET.', frontend: 'O Vitest/Jest do C#.' },
  { termo: 'Fact / Theory', dia: 10, definicao: 'Atributos do xUnit: um teste fixo, ou um teste executado com cada conjunto de InlineData.' },
  { termo: 'AAA', dia: 10, definicao: 'Arrange, Act, Assert: preparar, executar, conferir.' },
  { termo: 'Fake', dia: 10, definicao: 'Implementação falsa de uma interface, usada nos testes para controlar o que a dependência faz.' },
  { termo: 'Mock', dia: 10, definicao: 'Falso criado por biblioteca (NSubstitute, Moq) em tempo de execução, que também registra as chamadas recebidas.' },
]
