import Visualizador, { Caixa, Etiqueta, Sql, type Passo } from '../../../components/visualizacao/Visualizador.tsx'

const CODIGO = `IQueryable<Livro> consulta = db.Livros;

if (busca != null)
    consulta = consulta.Where(l => l.Titulo.Contains(busca));

consulta = consulta.Where(l => l.Preco <= 50);

var pagina = consulta
    .OrderBy(l => l.Titulo)
    .Select(l => new { l.Titulo, l.Preco })
    .Take(2)
    .ToList();`

interface Estado {
  receita: string[]
  sql: string | null
  executou: boolean
  resultado: string[] | null
}

const SQL_FINAL = `SELECT TOP(@p) [l].[Titulo], [l].[Preco]
FROM [Livros] AS [l]
WHERE [l].[Titulo] LIKE N'%' + @busca + N'%'
  AND [l].[Preco] <= 50.0
ORDER BY [l].[Titulo]`

const PASSOS: Passo<Estado>[] = [
  {
    linha: 0,
    texto: 'db.Livros é um IQueryable<Livro>: uma receita que, se executada agora, traria a tabela inteira. Mas ninguém executou nada.',
    estado: { receita: ['tabela Livros'], sql: null, executou: false, resultado: null },
  },
  {
    linha: 3,
    texto: 'O usuário preencheu a busca ("o"), então o Where entra. Ele não filtra nada ainda: só acrescenta um pedaço à receita.',
    estado: { receita: ['tabela Livros', 'Titulo contém busca'], sql: null, executou: false, resultado: null },
  },
  {
    linha: 5,
    texto: 'Mais um Where. Dois Where seguidos vão virar um AND no SQL. Continua sem ir ao banco.',
    estado: { receita: ['tabela Livros', 'Titulo contém busca', 'Preco <= 50'], sql: null, executou: false, resultado: null },
  },
  {
    linha: 8,
    texto: 'OrderBy, Select e Take também são só pedaços da receita. Repare: o Select diz que só queremos duas colunas, e o Take limita a 2 linhas.',
    estado: {
      receita: ['tabela Livros', 'Titulo contém busca', 'Preco <= 50', 'ordenar por Titulo', 'só Titulo e Preco', 'no máximo 2'],
      sql: null,
      executou: false,
      resultado: null,
    },
  },
  {
    linha: 11,
    texto: 'ToList é a fronteira. Agora o EF traduz a receita INTEIRA em um único SQL. A busca vira parâmetro; o 50 é constante porque estava escrito no código.',
    estado: {
      receita: ['tabela Livros', 'Titulo contém busca', 'Preco <= 50', 'ordenar por Titulo', 'só Titulo e Preco', 'no máximo 2'],
      sql: SQL_FINAL,
      executou: true,
      resultado: null,
    },
  },
  {
    linha: 11,
    texto: 'O banco faz todo o trabalho e devolve só 2 linhas com 2 colunas. É isso que trafega pela rede e vira objetos na memória. Se o ToList viesse antes do Where, a tabela inteira viria.',
    estado: {
      receita: ['tabela Livros', 'Titulo contém busca', 'Preco <= 50', 'ordenar por Titulo', 'só Titulo e Preco', 'no máximo 2'],
      sql: SQL_FINAL,
      executou: true,
      resultado: ['{ Titulo = "Dom Casmurro", Preco = 39.90 }', '{ Titulo = "Iracema", Preco = 29.90 }'],
    },
  },
]

function Estado({ estado }: { estado: Estado }) {
  return (
    <div className="space-y-4">
      <Caixa titulo="a receita (expression tree) até agora" destaque={!estado.executou}>
        <ol className="flex flex-wrap gap-2 pt-1">
          {estado.receita.map((r, i) => (
            <li key={r} className="entrada rounded-md border border-borda bg-superficie px-2 py-1 font-mono text-xs">
              {i > 0 && <span className="mr-1 text-destaque">→</span>}
              {r}
            </li>
          ))}
        </ol>
      </Caixa>
      <p className="flex items-center gap-2 text-sm text-suave">
        idas ao banco: <Etiqueta texto={estado.executou ? '1' : '0'} cor={estado.executou ? 'verde' : 'cinza'} />
      </p>
      <Sql texto={estado.sql} vazio="nada foi enviado: a consulta ainda não executou" />
      {estado.resultado && (
        <Caixa titulo="List na memória (2 objetos)" destaque>
          <ul className="space-y-1 font-mono text-sm">
            {estado.resultado.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Caixa>
      )}
    </div>
  )
}

export default function VisConsulta() {
  return (
    <Visualizador
      titulo="Montando uma consulta com filtros opcionais"
      descricao="Veja a receita crescer a cada linha e repare em quando o SQL finalmente é gerado."
      codigo={CODIGO}
      passos={PASSOS}
      Estado={Estado}
    />
  )
}
