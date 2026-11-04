import type { Dia, Termo } from '../../../tipos.ts'
import licao from '../licoes/dia-11.md?raw'

export const dia11: Dia = {
  numero: 11,
  titulo: 'Web API I: Program.cs, pipeline e controllers',
  resumo: 'O ASP.NET Core por dentro: serviços e pipeline, middlewares, configuração, DI por requisição, controllers, JSON e OpenAPI.',
  assunto: 'Web API',
  intro: [
    'Hoje a OficinaPro ganha uma Web API: um programa que recebe pedidos pela rede (HTTP) e responde em JSON. É assim que telas web, apps de celular e outros sistemas vão conversar com ela. A lição explica HTTP do zero.',
    'Graças aos dias 9 e 10, quase nada do que já existe muda: a API é só mais uma camada de apresentação, no lugar do menu do console. O trabalho é entender como uma requisição HTTP chega até o seu caso de uso, e como a resposta volta.',
  ],
  estudar: [
    'Criar o projeto de API com controllers e ligá-lo às camadas',
    'As duas metades do Program.cs: serviços e pipeline',
    'Middlewares: ida, volta, ordem e curto-circuito',
    'Configuração em camadas: appsettings, ambientes, user secrets',
    'DbContext com DbContextOptions e a API como projeto de inicialização das migrations',
    'Escopo de DI por requisição e o erro de Singleton com Scoped',
    'Controllers, rotas, restrições, model binding e ActionResult<T>',
    'JSON (camelCase, enums como texto) e testes com Swagger UI e arquivo .http',
  ],
  roteiro: [
    { tempo: '0h00 – 1h15', atividade: 'Ler até "Configuração" e rodar o "Veja funcionando". Criar uma API de rascunho e escrever o middleware cronômetro.' },
    { tempo: '1h15 – 2h45', atividade: 'Ler até o fim, criando no rascunho um controller com GET e POST e testando pelo Swagger.' },
    { tempo: '2h45 – 3h15', atividade: 'Pausa e teste rápido.' },
    { tempo: '3h15 – 6h30', atividade: 'Tarefas da OficinaPro: projeto da API, endpoints de OS e catálogo, middleware e documentação.' },
  ],
  licao,
  aulas: [
    { secao: 10, aulas: '191–196', sobre: 'Arquiteturas (PDF 3), provedores suportados (PDF 4) e o fluxo das operações (vídeo 5).' },
    { secao: 10, aulas: '197–205', sobre: 'O projeto JcmSoft.API: contexto com DbContextOptions, connection string no appsettings, controllers com GET/POST/PUT/DELETE e Swagger no .NET 9+ (projeto 19).' },
  ],
  leituras: [
    { titulo: 'Criar uma Web API com controllers', url: 'https://learn.microsoft.com/pt-br/aspnet/core/tutorials/first-web-api' },
    { titulo: 'Middleware do ASP.NET Core', url: 'https://learn.microsoft.com/pt-br/aspnet/core/fundamentals/middleware/' },
    { titulo: 'Configuração no ASP.NET Core', url: 'https://learn.microsoft.com/pt-br/aspnet/core/fundamentals/configuration/' },
    { titulo: 'Injeção de dependência no ASP.NET Core', url: 'https://learn.microsoft.com/pt-br/aspnet/core/fundamentals/dependency-injection' },
    { titulo: 'Roteamento para ações do controlador', url: 'https://learn.microsoft.com/pt-br/aspnet/core/mvc/controllers/routing' },
    { titulo: 'Gerar documentos OpenAPI', url: 'https://learn.microsoft.com/pt-br/aspnet/core/fundamentals/openapi/aspnetcore-openapi' },
  ],
  quiz: [
    {
      pergunta: 'O que acontece se você tentar builder.Services.AddScoped<...>() depois de builder.Build()?',
      opcoes: ['Funciona normalmente', 'Não é possível: depois do Build o contêiner está fechado', 'O serviço vira Singleton', 'Só funciona em Development'],
      correta: 1,
      explicacao: 'O Build fecha o contêiner. Registros vêm antes; o pipeline, depois.',
    },
    {
      pergunta: 'Num middleware, onde fica o código que roda depois que o controller produziu a resposta?',
      opcoes: ['Antes de await proximo(contexto)', 'Depois de await proximo(contexto)', 'Num método separado', 'No construtor'],
      correta: 1,
      explicacao: 'O await proximo() passa a requisição adiante e espera. O que vem depois roda na volta.',
    },
    {
      pergunta: 'Um middleware que não chama proximo(contexto)...',
      opcoes: ['Dá erro', 'Encerra o pipeline ali: os seguintes nem veem a requisição', 'É ignorado', 'Roda duas vezes'],
      correta: 1,
      explicacao: 'É o curto-circuito, como o HttpsRedirection com uma requisição em http.',
    },
    {
      pergunta: 'Na API, quantos DbContext existem com 10 requisições simultâneas?',
      opcoes: ['1, compartilhado', '10, um por requisição, porque ele é Scoped', 'Depende do pool de conexões', 'Nenhum até o SaveChanges'],
      correta: 1,
      explicacao: 'O ASP.NET cria um escopo por requisição. Cada uma tem o próprio contexto.',
    },
    {
      pergunta: 'Com [ApiController], de onde vem o parâmetro AbrirOsDados dados de uma action POST?',
      opcoes: ['Da query string', 'Do corpo da requisição, lido como JSON', 'Da rota', 'Do cabeçalho'],
      correta: 1,
      explicacao: 'Tipos complexos vêm do corpo; tipos simples, da rota ou da query string.',
    },
    {
      pergunta: 'Qual a resposta mais adequada para um POST que criou uma OS?',
      opcoes: ['200 com o id', '201 Created com o objeto e o cabeçalho Location (CreatedAtAction)', '204 No Content', '202 Accepted'],
      correta: 1,
      explicacao: '201 diz "criei", e o Location diz onde buscar o recurso criado.',
    },
    {
      pergunta: 'O status da OS aparece como 4 no JSON. Como fazer aparecer "Concluida"?',
      opcoes: ['Trocar o enum por string na entidade', 'Registrar o JsonStringEnumConverter nas opções de JSON', 'Usar [JsonPropertyName]', 'Não é possível'],
      correta: 1,
      explicacao: 'O conversor transforma todos os enums em texto na entrada e na saída.',
    },
  ],
  tarefas: [
    {
      id: 'd11-projeto-api',
      titulo: 'A API nasce',
      nivel: 'medio',
      exercita: ['webapi', 'appsettings', 'DbContextOptions', '-s Api'],
      resumo:
        'Quero a OficinaPro respondendo por HTTP. A API reaproveita as camadas que já existem; nada de copiar regra.',
      criterios: [
        'Um projeto de API com controllers na solução, referenciando Aplicação e Infraestrutura',
        'A connection string sai do código: fica no appsettings da API e chega ao contexto pelas opções',
        'As migrations passam a usar a API como projeto de inicialização; o NOTAS.md é atualizado com os comandos novos',
        'O console continua funcionando, recebendo a connection string de algum lugar fora do contexto (decida onde e justifique em NOTAS.md)',
        'GET /api/saude (ou equivalente) responde 200, para eu saber que está no ar',
      ],
      dica: 'O método de extensão da Infraestrutura do dia 9 agora precisa receber a configuração (ou a connection string). API e console chamam o mesmo método.',
    },
    {
      id: 'd11-ordens-leitura',
      titulo: 'Consultar ordens de serviço',
      nivel: 'medio',
      exercita: ['HttpGet', 'rotas', 'FromQuery', 'NotFound'],
      resumo: 'O balcão vai precisar ver uma OS e listar as OS de um status. Use as consultas que você criou ontem.',
      criterios: [
        'GET de uma OS pelo número devolve a ficha completa; número inexistente devolve 404',
        'GET da lista aceita um filtro opcional de status pela query string',
        'Um número que não é inteiro na rota não chega na action',
        'Status aparece como texto no JSON, e as propriedades em camelCase',
      ],
      dica: 'Confira no Swagger o que acontece com /api/ordens/abc e com /api/ordens/9999. São coisas diferentes.',
    },
    {
      id: 'd11-ordens-escrita',
      titulo: 'Abrir e movimentar OS pela API',
      nivel: 'desafio',
      exercita: ['HttpPost', 'HttpPatch', 'CreatedAtAction'],
      resumo:
        'Agora abrir OS e mudar status pela API, usando os casos de uso do dia 10 sem mudar uma linha deles.',
      criterios: [
        'POST abre a OS e responde 201, com a OS criada no corpo e o Location apontando para o GET dela',
        'Uma rota de alteração de status (PATCH) devolve o status atual e a data de saída',
        'Por enquanto, regra violada vira 400 com a mensagem da regra; OS inexistente vira 404',
        'Os controllers não têm regra de negócio, Include nem SaveChanges',
      ],
      dica: 'Amanhã o tratamento das exceções sai das actions e vai para um lugar só. Hoje, um try/catch é aceitável.',
    },
    {
      id: 'd11-catalogo',
      titulo: 'Catálogo para as telas',
      nivel: 'facil',
      exercita: ['HttpGet', 'DTO de leitura'],
      resumo: 'A tela de abrir OS vai precisar de listas para escolher: serviços com preço e mecânicos ativos.',
      criterios: [
        'GET de serviços com id, nome e preço, em ordem alfabética',
        'GET de mecânicos ativos com id, nome e especialidade',
        'Nenhum dado pessoal do mecânico (CPF) aparece na resposta',
      ],
      dica: 'Lembre do dia 4: os dados pessoais estão separados justamente para isso.',
    },
    {
      id: 'd11-middleware',
      titulo: 'Cronômetro e documentação',
      nivel: 'facil',
      exercita: ['middleware', 'OpenAPI', 'Swagger UI', '.http'],
      resumo:
        'Quero saber quanto tempo cada chamada leva, e quero poder testar a API sem escrever uma tela.',
      criterios: [
        'Um middleware próprio registra no log o método, o caminho, o status e o tempo de cada requisição',
        'Swagger UI disponível só em desenvolvimento',
        'Um arquivo .http com uma requisição para cada endpoint, incluindo um caso de erro',
        'Em NOTAS.md: o que acontece com o cronômetro se você colocá-lo depois do MapControllers? Teste e explique',
      ],
      dica: 'Para o status, olhe a resposta depois do await. Antes dele, ela ainda não existe.',
    },
  ],
}

export const termos11: Termo[] = [
  { termo: 'ASP.NET Core', dia: 11, definicao: 'Framework web do .NET para APIs, sites e serviços.' },
  { termo: 'Kestrel', dia: 11, definicao: 'Servidor web embutido no ASP.NET Core, ligado pelo app.Run().' },
  { termo: 'Middleware', dia: 11, definicao: 'Etapa do pipeline que age na ida e na volta de cada requisição.', frontend: 'Interceptors do axios, ou o next() do Express.' },
  { termo: 'Pipeline', dia: 11, definicao: 'A sequência de middlewares, na ordem em que foram adicionados.' },
  { termo: 'Curto-circuito', dia: 11, definicao: 'Um middleware responde sem chamar o próximo; os seguintes nem veem a requisição.' },
  { termo: 'HttpContext', dia: 11, definicao: 'Objeto com a requisição, a resposta e os serviços do escopo de uma requisição.' },
  { termo: 'appsettings.json', dia: 11, definicao: 'Arquivo de configuração, sobrescrito por appsettings.{Ambiente}.json, user secrets e variáveis de ambiente.', frontend: 'O .env e o .env.development do Vite.' },
  { termo: 'User secrets', dia: 11, definicao: 'Configurações sensíveis de desenvolvimento guardadas fora da pasta do projeto.' },
  { termo: 'Controller', dia: 11, definicao: 'Classe que agrupa os endpoints de um recurso; cada método público é uma action.' },
  { termo: 'Model binding', dia: 11, definicao: 'Preenchimento automático dos parâmetros da action a partir da rota, query string ou corpo.' },
  { termo: 'Restrição de rota', dia: 11, definicao: 'Condição num parâmetro de rota, como {id:int}. Se não casar, a action não é escolhida.' },
  { termo: 'ActionResult<T>', dia: 11, definicao: 'Retorno de action que pode ser uma resposta HTTP qualquer ou um T (200 com JSON).' },
  { termo: 'OpenAPI', dia: 11, definicao: 'Formato padrão de descrição de APIs; lido pelo Swagger UI e por geradores de clientes.' },
  { termo: 'Minimal API', dia: 11, definicao: 'Estilo de endpoints com lambdas (app.MapGet...), sem classes de controller.' },
]
