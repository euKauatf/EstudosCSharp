import Visualizador, { Caixa, Etiqueta, Sql, type Passo } from '../../../components/visualizacao/Visualizador.tsx'

const CODIGO = `// lazy loading ligado: navegações virtual
var autores = db.Autores.ToList();

foreach (var a in autores)
    Console.WriteLine($"{a.Nome}: {a.Livros.Count}");

// a correção: uma consulta só
var resumo = db.Autores
    .Select(a => new { a.Nome, Qtd = a.Livros.Count })
    .ToList();`

interface Estado {
  consultas: number
  sql: string | null
  saida: string[]
  corrigido: boolean
}

const LISTA = 'SELECT [a].[Id], [a].[Nome] FROM [Autores] AS [a]'
const filhos = (id: number) => `SELECT [l].[Id], [l].[AutorId], [l].[Titulo]
FROM [Livros] AS [l]
WHERE [l].[AutorId] = @p_${id}   -- id do autor ${id}`
const PROJECAO = `SELECT [a].[Nome], (
    SELECT COUNT(*) FROM [Livros] AS [l]
    WHERE [a].[Id] = [l].[AutorId]) AS [Qtd]
FROM [Autores] AS [a]`

const AUTORES = ['Machado: 3', 'Alencar: 2', 'Clarice: 2']

const PASSOS: Passo<Estado>[] = [
  { linha: 1, texto: 'Uma consulta traz os 3 autores. Até aqui, tudo certo: 1 ida ao banco.', estado: { consultas: 1, sql: LISTA, saida: [], corrigido: false } },
  {
    linha: 4,
    texto: 'Primeira volta do laço. Ao ler a.Livros, o proxy percebe que os livros do Machado não foram carregados e dispara uma consulta, sem você ter escrito nada.',
    estado: { consultas: 2, sql: filhos(1), saida: AUTORES.slice(0, 1), corrigido: false },
  },
  {
    linha: 4,
    texto: 'Segunda volta: outra consulta, agora para os livros do Alencar.',
    estado: { consultas: 3, sql: filhos(2), saida: AUTORES.slice(0, 2), corrigido: false },
  },
  {
    linha: 4,
    texto: 'Terceira volta: mais uma. Com 3 autores foram 4 consultas (1 + N). Com 1000 autores seriam 1001, e o código continuaria parecendo inocente.',
    estado: { consultas: 4, sql: filhos(3), saida: AUTORES, corrigido: false },
  },
  {
    linha: 8,
    texto: 'A correção para "nome e quantidade": projetar. O EF transforma o Count da navegação numa subconsulta dentro do mesmo SQL.',
    estado: { consultas: 1, sql: PROJECAO, saida: [], corrigido: true },
  },
  {
    linha: 9,
    texto: 'Uma ida ao banco, o mesmo resultado, e nenhum livro foi carregado na memória: o banco contou e devolveu só o número.',
    estado: { consultas: 1, sql: PROJECAO, saida: AUTORES, corrigido: true },
  },
]

function Estado({ estado }: { estado: Estado }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-suave">{estado.corrigido ? 'consultas da versão corrigida:' : 'consultas enviadas até agora:'}</span>
        <span className="flex gap-1">
          {Array.from({ length: estado.consultas }, (_, i) => (
            <span key={i} className={`entrada h-6 w-6 rounded-md ${estado.corrigido ? 'bg-emerald-500' : i === 0 ? 'bg-destaque' : 'bg-rose-500'}`} />
          ))}
        </span>
        <Etiqueta texto={String(estado.consultas)} cor={estado.corrigido ? 'verde' : estado.consultas > 1 ? 'vermelho' : 'azul'} />
      </div>
      <Sql texto={estado.sql} />
      <Caixa titulo="console">
        {estado.saida.length ? (
          <ul className="font-mono text-sm">
            {estado.saida.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-suave">nada impresso ainda</p>
        )}
      </Caixa>
    </div>
  )
}

export default function VisNmais1() {
  return (
    <Visualizador
      titulo="O problema N+1 e a correção"
      descricao="Conte as idas ao banco: primeiro com lazy loading dentro de um laço, depois com projeção."
      codigo={CODIGO}
      passos={PASSOS}
      Estado={Estado}
    />
  )
}
