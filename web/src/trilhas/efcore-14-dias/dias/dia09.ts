import type { Dia, Termo } from '../../../tipos.ts'
import licao from '../licoes/dia-09.md?raw'

export const dia09: Dia = {
  numero: 9,
  titulo: 'Clean Architecture I: camadas e domínio rico',
  resumo: 'Camadas, regra de dependência, inversão e injeção de dependência, e entidades que protegem as próprias regras.',
  assunto: 'Clean Architecture',
  intro: [
    'O EF Core puro acabou ontem. Hoje a pergunta muda de "como falo com o banco" para "onde cada coisa deve morar". Daqui a dois dias a OficinaPro ganha uma API, e as regras da oficina não podem ser copiadas e coladas do console para lá.',
    'É um dia mais de conceitos e de reorganização do que de código novo. A OficinaPro vai ser dividida em camadas, as dependências passam a chegar pelo construtor, e a ordem de serviço passa a se proteger sozinha das mudanças inválidas.',
  ],
  estudar: [
    'Por que separar regra, tela e banco',
    'As quatro camadas: Domínio, Aplicação, Infraestrutura e Apresentação',
    'A regra de dependência e as referências entre projetos',
    'Inversão de dependência com interfaces de repositório',
    'Injeção de dependência, ServiceCollection e escopos',
    'Tempos de vida: Transient, Scoped e Singleton',
    'Modelo anêmico × domínio rico: private set, coleções somente leitura, construtores e invariantes',
    'Exceções de domínio',
  ],
  roteiro: [
    { tempo: '0h00 – 1h30', atividade: 'Ler até "Quem entrega as implementações" e rodar o "Veja funcionando".' },
    { tempo: '1h30 – 2h30', atividade: 'Ler até o fim. Desenhar no papel as camadas da OficinaPro e onde cada classe atual vai morar.' },
    { tempo: '2h30 – 3h00', atividade: 'Pausa e teste rápido.' },
    { tempo: '3h00 – 6h30', atividade: 'Tarefas da OficinaPro: projetos, OS rica, repositórios, DI e o primeiro caso de uso.' },
  ],
  licao,
  aulas: [
    { secao: 1, aulas: '9–12', sobre: 'A estrutura de projetos do curso (Domain, EFCore, Console) é um primeiro passo de separação em camadas. O curso não cobre Clean Architecture: hoje, as leituras são o material principal.' },
    { secao: 10, aulas: '191–195', sobre: 'Início da seção de Web API: veja como o projeto do curso registra o contexto e os serviços no Program.cs (DI).' },
  ],
  leituras: [
    { titulo: 'Arquiteturas comuns de aplicativos Web (Clean Architecture no .NET)', url: 'https://learn.microsoft.com/pt-br/dotnet/architecture/modern-web-apps-azure/common-web-application-architectures' },
    { titulo: 'The Clean Architecture (Robert C. Martin, em inglês)', url: 'https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html' },
    { titulo: 'Injeção de dependência no .NET', url: 'https://learn.microsoft.com/pt-br/dotnet/core/extensions/dependency-injection' },
    { titulo: 'Modelo de domínio rico com EF Core', url: 'https://learn.microsoft.com/pt-br/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/net-core-microservice-domain-model' },
    { titulo: 'Backing fields no EF Core', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/backing-field' },
    { titulo: 'Construtores de entidades no EF Core', url: 'https://learn.microsoft.com/pt-br/ef/core/modeling/constructors' },
  ],
  quiz: [
    {
      pergunta: 'A regra "um leitor tem no máximo 3 livros emprestados" deve morar em qual camada?',
      opcoes: ['Apresentação', 'Aplicação', 'Domínio', 'Infraestrutura'],
      correta: 2,
      explicacao: 'É uma regra de negócio que vale em qualquer porta de entrada. Fica na entidade, no Domínio.',
    },
    {
      pergunta: 'Qual referência entre projetos viola a regra de dependência?',
      opcoes: ['Application → Domain', 'Infrastructure → Application', 'Domain → Infrastructure', 'Console → Infrastructure'],
      correta: 2,
      explicacao: 'O Domínio é o centro e não conhece ninguém. Uma referência dele para a Infraestrutura aponta para fora.',
    },
    {
      pergunta: 'O caso de uso precisa buscar dados, mas a Aplicação não pode referenciar a Infraestrutura. Como resolver?',
      opcoes: [
        'Colocar o DbContext na Aplicação',
        'A Aplicação declara uma interface; a Infraestrutura a implementa e o contêiner entrega a implementação',
        'Usar SQL direto no caso de uso',
        'Fazer a Infraestrutura chamar o caso de uso',
      ],
      correta: 1,
      explicacao: 'É a inversão de dependência: quem usa define o contrato, quem implementa se adapta.',
    },
    {
      pergunta: 'Dois repositórios resolvidos no mesmo escopo recebem...',
      opcoes: ['Contextos diferentes', 'O mesmo DbContext, porque ele é Scoped', 'Nenhum contexto', 'O contexto singleton da aplicação'],
      correta: 1,
      explicacao: 'Scoped = uma instância por escopo. Por isso o SaveChanges de um enxerga as mudanças feitas pelo outro.',
    },
    {
      pergunta: 'Por que a entidade rica tem um construtor privado sem parâmetros?',
      opcoes: ['Para o contêiner de DI', 'Para o EF Core criar o objeto ao ler do banco, sem permitir que outros códigos criem uma entidade inválida', 'Por exigência do C#', 'Para os testes'],
      correta: 1,
      explicacao: 'O EF consegue usar construtores privados. O público fica reservado para quem cria uma entidade de verdade, com os dados obrigatórios.',
    },
    {
      pergunta: 'O que expor publicamente no lugar de List<Item> para que ninguém adicione itens sem passar pela regra?',
      opcoes: ['List<Item> com set privado', 'IReadOnlyCollection<Item>, apoiada numa lista privada', 'Um array público', 'Item[] com init'],
      correta: 1,
      explicacao: 'Com "List com set privado" ainda dá para chamar Add na lista. Uma coleção somente leitura fecha essa porta.',
    },
    {
      pergunta: 'Qual a vantagem de uma RegraDeNegocioException em vez de Exception?',
      opcoes: ['É mais rápida', 'A apresentação consegue distinguir regra violada (mostrar a mensagem) de erro inesperado', 'Não precisa de try/catch', 'O EF trata sozinho'],
      correta: 1,
      explicacao: 'O tipo da exceção carrega o significado. Na API, ela vai virar uma resposta 4xx com a mensagem.',
    },
  ],
  tarefas: [
    {
      id: 'd9-projetos',
      titulo: 'A oficina em camadas',
      nivel: 'medio',
      exercita: ['projetos', 'referências', 'regra de dependência'],
      resumo:
        'Antes da API, quero a solução organizada em camadas, com as dependências apontando para dentro e o compilador vigiando.',
      criterios: [
        'Um projeto de Aplicação novo; o Data pode ganhar o nome de Infrastructure ou continuar como está, mas ocupa o papel de Infraestrutura',
        'Referências exatamente na direção da regra: Domínio não referencia nada; a Aplicação, só o Domínio',
        'Os pacotes do EF Core aparecem só na Infraestrutura (e o pacote Design no projeto de inicialização)',
        'Em NOTAS.md: um desenho de quem referencia quem, e o que aconteceu quando você tentou usar o DbContext dentro do Domínio',
        'As migrations continuam funcionando (dotnet ef migrations list sem erro)',
      ],
      dica: 'Se renomear o Data, os comandos do dia 8 mudam o -p. Atualize o NOTAS.md.',
    },
    {
      id: 'd9-os-rica',
      titulo: 'A OS que se protege',
      nivel: 'desafio',
      exercita: ['domínio rico', 'private set', 'invariantes', 'backing field'],
      resumo:
        'Hoje qualquer parte do código muda o status de uma OS para o que quiser. Quero que a própria OS só aceite as mudanças que fazem sentido na oficina.',
      criterios: [
        'Uma OS só pode ser criada com veículo, cliente e km de entrada; nasce Aberta, com a data de entrada',
        'O status muda só por métodos; caminho válido: Aberta → EmDiagnostico → EmExecucao ⇄ AguardandoPeca → Concluida → Entregue',
        'Cancelar é possível em qualquer ponto antes de Concluida; entregar preenche a data de saída',
        'Itens só entram por um método, só enquanto a OS não estiver concluída, entregue ou cancelada; o valor total é recalculado sozinho e não tem set público',
        'Qualquer violação lança a exceção de regra de negócio da oficina, com uma mensagem que o balconista entenda',
        'Uma migration de teste depois da mudança sai vazia (a mudança é só no C#) e é removida',
      ],
      dica: 'Uma forma limpa de validar as transições é um método privado que recebe os status de origem permitidos. Pense em quantos ifs repetidos isso evita.',
    },
    {
      id: 'd9-repositorios',
      titulo: 'Repositórios atrás de interfaces',
      nivel: 'medio',
      exercita: ['interfaces', 'inversão de dependência'],
      resumo:
        'A camada de aplicação não pode conhecer o EF Core. Ela pede o que precisa por contratos, e a infraestrutura cumpre.',
      criterios: [
        'Interfaces na Aplicação para o que os casos de uso precisam: ordens de serviço, veículos, serviços e mecânicos',
        'Implementações na Infraestrutura, usando o contexto',
        'Os métodos refletem as necessidades da oficina (ex.: obter OS com itens), não um CRUD genérico de tudo',
        'Nenhum tipo do EF Core (DbSet, IQueryable do EF, Include) aparece nas interfaces',
      ],
      dica: 'Comece pelos casos de uso: escreva o que eles precisam pedir e só então crie o método no contrato.',
    },
    {
      id: 'd9-caso-de-uso',
      titulo: 'Abrir e movimentar a OS pela Aplicação',
      nivel: 'desafio',
      exercita: ['caso de uso', 'exceções de domínio', 'apresentação fina'],
      resumo:
        'As opções "abrir OS" e "mudar status" saem do menu e vão para a camada de aplicação. O menu só pergunta, chama e mostra.',
      criterios: [
        'Um serviço de aplicação com as operações de abrir OS e mudar status, recebendo só dados simples (ids, placa, quantidades)',
        'O menu não contém regra de negócio nem consulta ao banco nessas opções',
        'Regras violadas aparecem no console como mensagem amigável; erros inesperados aparecem de outro jeito',
        'Tudo o que funcionava nessas opções nos dias 7 e 8 continua funcionando',
      ],
      dica: 'Um bom teste: leia o método do menu em voz alta. Se aparecer "Include" ou "status == ...", ainda tem coisa no lugar errado.',
    },
    {
      id: 'd9-di',
      titulo: 'O contêiner monta tudo',
      nivel: 'medio',
      exercita: ['ServiceCollection', 'AddScoped', 'CreateScope'],
      resumo:
        'Não quero nenhum new de repositório ou de serviço espalhado pelos menus. Quero ver o sistema montado num lugar só.',
      criterios: [
        'O registro de contexto, repositórios e serviços fica num único lugar do console',
        'Cada opção do menu cria o próprio escopo e pede o serviço ao contêiner',
        'Em NOTAS.md: o que aconteceria se o contexto fosse registrado como Singleton num programa que roda o dia todo',
      ],
      dica: 'Um método de extensão na Infraestrutura (por exemplo, AdicionarInfraestrutura) deixa o Program.cs bem curto e é o que você vai reaproveitar na API.',
    },
  ],
}

export const termos09: Termo[] = [
  { termo: 'Clean Architecture', dia: 9, definicao: 'Organização em camadas concêntricas com as dependências apontando para o domínio, no centro.' },
  { termo: 'Camada de Domínio', dia: 9, definicao: 'Entidades e regras de negócio. Não depende de nenhuma outra camada nem de tecnologia.' },
  { termo: 'Camada de Aplicação', dia: 9, definicao: 'Casos de uso e as interfaces do que eles precisam do mundo de fora.' },
  { termo: 'Camada de Infraestrutura', dia: 9, definicao: 'Implementações concretas: DbContext, repositórios com EF Core, e-mail, arquivos.' },
  { termo: 'Regra de dependência', dia: 9, definicao: 'Uma camada só conhece as mais internas. No .NET, garantida pelas referências entre projetos.' },
  { termo: 'Inversão de dependência', dia: 9, definicao: 'Quem usa define a interface; o detalhe técnico a implementa. A seta passa a apontar para a regra.', frontend: 'Tipar a prop como função e deixar o pai escolher a implementação.' },
  { termo: 'Injeção de dependência', dia: 9, definicao: 'Receber as dependências pelo construtor em vez de criá-las por dentro.' },
  { termo: 'Contêiner de DI', dia: 9, definicao: 'Componente que, a partir de registros, cria e entrega os objetos com todas as dependências.', frontend: 'Um Context Provider que lê o construtor e entrega tudo sozinho.' },
  { termo: 'Scoped / Transient / Singleton', dia: 9, definicao: 'Tempo de vida de um registro: por escopo, por pedido ou um só para a aplicação.' },
  { termo: 'Repository', dia: 9, definicao: 'Objeto que se comporta como uma coleção de entidades e esconde como elas são buscadas e gravadas.' },
  { termo: 'Modelo anêmico', dia: 9, definicao: 'Entidades com só get/set públicos; as regras ficam espalhadas fora delas.' },
  { termo: 'Domínio rico', dia: 9, definicao: 'Entidades que protegem os próprios dados e só mudam por métodos que aplicam as regras.', frontend: 'Um reducer: o estado só muda por ações válidas.' },
  { termo: 'Invariante', dia: 9, definicao: 'Condição que é sempre verdadeira para qualquer instância válida da entidade.' },
]
