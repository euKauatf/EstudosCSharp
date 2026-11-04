import Visualizador, { Caixa, Etiqueta, Sql, type Passo } from '../../../components/visualizacao/Visualizador.tsx'

const CODIGO = `var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AdicionarInfraestrutura(builder.Configuration);
var app = builder.Build();

app.UseHttpsRedirection();
app.Use(async (contexto, proximo) =>
{
    var inicio = Stopwatch.GetTimestamp();
    await proximo(contexto);
    app.Logger.LogInformation("... em {Ms} ms", Stopwatch.GetElapsedTime(inicio).TotalMilliseconds);
});
app.MapControllers();

app.Run();`

type Etapa = 'HttpsRedirection' | 'Cronômetro' | 'Endpoint'
type Situacao = 'parado' | 'ida' | 'esperando' | 'volta' | 'pulado'

interface Estado {
  requisicao: string | null
  etapas: Record<Etapa, Situacao>
  escopo: string[]
  resposta: string | null
  sql?: string | null
  log?: string
}

const ETAPAS: Etapa[] = ['HttpsRedirection', 'Cronômetro', 'Endpoint']

const ROTULO: Record<Situacao, { texto: string; cor: 'verde' | 'amarelo' | 'vermelho' | 'azul' | 'cinza' }> = {
  parado: { texto: 'parado', cor: 'cinza' },
  ida: { texto: '→ ida', cor: 'azul' },
  esperando: { texto: 'esperando a volta', cor: 'amarelo' },
  volta: { texto: '← volta', cor: 'verde' },
  pulado: { texto: 'nem viu', cor: 'vermelho' },
}

const parados: Record<Etapa, Situacao> = { HttpsRedirection: 'parado', 'Cronômetro': 'parado', Endpoint: 'parado' }
const REQ1 = 'GET https://localhost:7001/api/ordens/42'
const REQ2 = 'GET http://localhost:5001/api/ordens/42'
const ESCOPO = ['OrdensController', 'OrdemServicoConsultas', 'OficinaContext']
const SQL = `SELECT [o].[Id], [o].[Status], [c].[Nome], [v].[Placa], ...
FROM [oficina].[OrdensServico] AS [o]
INNER JOIN [oficina].[Clientes] AS [c] ON ...
WHERE [o].[Id] = @id`
const JSON_OS = '200 OK · { "numero": 42, "status": "EmExecucao", "cliente": "Marta", ... }'

const PASSOS: Passo<Estado>[] = [
  {
    linha: 1,
    texto: 'Antes do Build: só registros no contêiner. Nada roda ainda; é a lista de "quando pedirem X, entregue Y".',
    estado: { requisicao: null, etapas: parados, escopo: [], resposta: null },
  },
  {
    linha: 5,
    texto: 'Depois do Build, cada Use/Map acrescenta uma etapa ao corredor, na ordem em que aparece. O app.Run liga o servidor e fica esperando.',
    estado: { requisicao: null, etapas: parados, escopo: [], resposta: null },
  },
  {
    linha: 5,
    texto: 'Chega uma requisição em https. O HttpsRedirection confere: já é https, então só passa adiante.',
    estado: { requisicao: REQ1, etapas: { ...parados, HttpsRedirection: 'ida' }, escopo: [], resposta: null },
  },
  {
    linha: 8,
    texto: 'O nosso middleware, na ida: anota a hora de início.',
    estado: { requisicao: REQ1, etapas: { HttpsRedirection: 'esperando', 'Cronômetro': 'ida', Endpoint: 'parado' }, escopo: [], resposta: null },
  },
  {
    linha: 9,
    texto: 'await proximo(contexto): passa a requisição adiante e fica parado aqui até a resposta voltar.',
    estado: { requisicao: REQ1, etapas: { HttpsRedirection: 'esperando', 'Cronômetro': 'esperando', Endpoint: 'parado' }, escopo: [], resposta: null },
  },
  {
    linha: 12,
    texto: 'O roteamento encontra a action OrdensController.Obter(42). O contêiner cria, dentro do escopo desta requisição, o controller e tudo de que ele precisa, inclusive um DbContext novinho.',
    estado: { requisicao: REQ1, etapas: { HttpsRedirection: 'esperando', 'Cronômetro': 'esperando', Endpoint: 'ida' }, escopo: ESCOPO, resposta: null, sql: SQL },
  },
  {
    linha: 12,
    texto: 'A action devolve Ok(dto). O DTO vira JSON em camelCase e a resposta começa a voltar pelo mesmo corredor.',
    estado: { requisicao: REQ1, etapas: { HttpsRedirection: 'esperando', 'Cronômetro': 'esperando', Endpoint: 'volta' }, escopo: ESCOPO, resposta: JSON_OS },
  },
  {
    linha: 10,
    texto: 'De volta ao cronômetro, depois do await: a resposta já existe (status 200), e ele registra quanto tempo levou.',
    estado: { requisicao: REQ1, etapas: { HttpsRedirection: 'esperando', 'Cronômetro': 'volta', Endpoint: 'parado' }, escopo: ESCOPO, resposta: JSON_OS, log: 'GET /api/ordens/42 → 200 em 38 ms' },
  },
  {
    linha: 5,
    texto: 'O HttpsRedirection não tem nada a fazer na volta. A resposta sai para o cliente e o escopo é descartado: controller e DbContext deixam de existir.',
    estado: { requisicao: REQ1, etapas: { HttpsRedirection: 'volta', 'Cronômetro': 'parado', Endpoint: 'parado' }, escopo: [], resposta: JSON_OS, log: 'GET /api/ordens/42 → 200 em 38 ms' },
  },
  {
    linha: 5,
    texto: 'Outra requisição, agora em http. O HttpsRedirection responde na hora com um redirecionamento e NÃO chama o próximo: é um curto-circuito.',
    estado: { requisicao: REQ2, etapas: { HttpsRedirection: 'volta', 'Cronômetro': 'pulado', Endpoint: 'pulado' }, escopo: [], resposta: '307 Temporary Redirect · Location: https://localhost:7001/api/ordens/42' },
  },
  {
    linha: 5,
    texto: 'Nem o cronômetro nem o controller viram essa requisição: nenhum log, nenhum escopo, nenhuma consulta. É por isso que a ordem dos middlewares importa tanto.',
    estado: { requisicao: REQ2, etapas: { HttpsRedirection: 'parado', 'Cronômetro': 'pulado', Endpoint: 'pulado' }, escopo: [], resposta: '307 Temporary Redirect · Location: https://localhost:7001/api/ordens/42' },
  },
]

function Estado({ estado }: { estado: Estado }) {
  return (
    <div className="space-y-4">
      <Caixa titulo="requisição">
        <p className="font-mono text-sm">{estado.requisicao ?? 'nenhuma ainda'}</p>
      </Caixa>
      <div className="grid gap-2 sm:grid-cols-3">
        {ETAPAS.map((e, i) => {
          const s = estado.etapas[e]
          return (
            <Caixa key={e} titulo={`etapa ${i + 1}`} destaque={s === 'ida' || s === 'volta'}>
              <p className="font-semibold">{e}</p>
              <div className="mt-1">
                <Etiqueta texto={ROTULO[s].texto} cor={ROTULO[s].cor} />
              </div>
            </Caixa>
          )
        })}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Caixa titulo="escopo da requisição (DI)">
          {estado.escopo.length ? (
            <ul className="font-mono text-sm">
              {estado.escopo.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-suave">nenhum objeto vivo</p>
          )}
        </Caixa>
        <Caixa titulo="resposta">
          <p className="font-mono text-sm break-words">{estado.resposta ?? '...'}</p>
          {estado.log && <p className="mt-2 font-mono text-xs text-suave">log: {estado.log}</p>}
        </Caixa>
      </div>
      {estado.sql !== undefined && <Sql texto={estado.sql} />}
    </div>
  )
}

export default function VisPipeline() {
  return (
    <Visualizador
      titulo="Uma requisição atravessando o pipeline"
      descricao="Duas requisições: uma vai até o controller e volta; a outra é cortada pelo primeiro middleware."
      codigo={CODIGO}
      passos={PASSOS}
      Estado={Estado}
    />
  )
}
