import Visualizador, { Caixa, Etiqueta, Sql, type Passo } from '../../../components/visualizacao/Visualizador.tsx'

const CODIGO = `using var db = new BibliotecaContext();

var livro = new Livro { Titulo = "Iracema", Preco = 29.90m };

db.Livros.Add(livro);

db.SaveChanges();

Console.WriteLine(livro.Id);`

type EstadoRastreio = 'Detached' | 'Added' | 'Unchanged'

interface Estado {
  contexto: boolean
  objeto: { id: string } | null
  rastreio: EstadoRastreio | null
  sql: string | null
  linhas: { id: number; titulo: string; preco: string }[]
  console: string | null
}

const BANCO = [{ id: 1, titulo: 'Dom Casmurro', preco: '39.90' }]
const INSERT = `INSERT INTO [Livros] ([Preco], [Titulo])
OUTPUT INSERTED.[Id]
VALUES (@p0, @p1);`

const base: Estado = { contexto: false, objeto: null, rastreio: null, sql: null, linhas: BANCO, console: null }

const PASSOS: Passo<Estado>[] = [
  {
    linha: -1,
    texto: 'O banco já tem um livro (Id 1). Nada do programa rodou ainda.',
    estado: base,
  },
  {
    linha: 0,
    texto: 'Cria o DbContext: a "sessão" com o banco. Repare que nenhum SQL foi enviado: criar o contexto não abre conversa nenhuma ainda.',
    estado: { ...base, contexto: true },
  },
  {
    linha: 2,
    texto: 'Um objeto Livro comum, na memória. O Id é 0 porque ninguém deu valor a ele. O contexto ainda nem sabe que este objeto existe: o estado é Detached (solto).',
    estado: { ...base, contexto: true, objeto: { id: '0' }, rastreio: 'Detached' },
  },
  {
    linha: 4,
    texto: 'Add não fala com o banco. Ele só anota no contexto: "este objeto é novo, insira quando eu mandar". O estado passa a ser Added.',
    estado: { ...base, contexto: true, objeto: { id: '0 (temporário)' }, rastreio: 'Added' },
  },
  {
    linha: 6,
    texto: 'SaveChanges percorre tudo o que está anotado. Achou um objeto Added, então gera um INSERT e envia ao banco, dentro de uma transação.',
    estado: { ...base, contexto: true, objeto: { id: '0 (temporário)' }, rastreio: 'Added', sql: INSERT },
  },
  {
    linha: 6,
    texto: 'O banco grava a linha e gera o Id 2 (IDENTITY). O OUTPUT INSERTED.[Id] devolve esse número, e o EF o copia para o objeto. O estado vira Unchanged: memória e banco agora estão iguais.',
    estado: {
      ...base,
      contexto: true,
      objeto: { id: '2' },
      rastreio: 'Unchanged',
      sql: INSERT,
      linhas: [...BANCO, { id: 2, titulo: 'Iracema', preco: '29.90' }],
    },
  },
  {
    linha: 8,
    texto: 'O mesmo objeto que você criou agora tem Id 2. Não foi criado um objeto novo: o EF preencheu o seu.',
    estado: {
      ...base,
      contexto: true,
      objeto: { id: '2' },
      rastreio: 'Unchanged',
      sql: INSERT,
      linhas: [...BANCO, { id: 2, titulo: 'Iracema', preco: '29.90' }],
      console: '2',
    },
  },
]

const COR: Record<EstadoRastreio, 'cinza' | 'amarelo' | 'verde'> = { Detached: 'cinza', Added: 'amarelo', Unchanged: 'verde' }

function Estado({ estado }: { estado: Estado }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Caixa titulo="objeto livro (memória)" destaque={estado.objeto !== null}>
          {estado.objeto ? (
            <div className="font-mono text-sm leading-relaxed">
              <p>Id = {estado.objeto.id}</p>
              <p>Titulo = "Iracema"</p>
              <p>Preco = 29.90</p>
            </div>
          ) : (
            <p className="text-sm text-suave">ainda não existe</p>
          )}
        </Caixa>
        <Caixa titulo="ChangeTracker do contexto" destaque={estado.rastreio === 'Added'}>
          {!estado.contexto ? (
            <p className="text-sm text-suave">sem contexto</p>
          ) : estado.rastreio ? (
            <p className="flex items-center gap-2 text-sm">
              livro → <Etiqueta texto={estado.rastreio} cor={COR[estado.rastreio]} />
            </p>
          ) : (
            <p className="text-sm text-suave">nada rastreado</p>
          )}
        </Caixa>
      </div>
      <Sql texto={estado.sql} />
      <div className="overflow-hidden rounded-lg border border-borda">
        <p className="bg-fundo px-3 py-1.5 font-mono text-xs text-suave">tabela Livros (banco)</p>
        <table className="w-full font-mono text-sm">
          <tbody>
            {estado.linhas.map((l) => (
              <tr key={l.id} className={`border-t border-borda ${l.id === 2 ? 'bg-emerald-500/10' : ''}`}>
                <td className="px-3 py-1.5 text-suave">{l.id}</td>
                <td className="px-3 py-1.5 text-texto">{l.titulo}</td>
                <td className="px-3 py-1.5 text-right text-texto">{l.preco}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {estado.console && (
        <div className="rounded-lg bg-codigo px-3 py-2 font-mono text-sm text-[#a8e27a]">
          <span className="text-xs text-[#9a9db0]">console </span>
          {estado.console}
        </div>
      )}
    </div>
  )
}

export default function VisSaveChanges() {
  return (
    <Visualizador
      titulo="Do Add ao INSERT"
      descricao="O que acontece no objeto, no contexto e no banco a cada linha de um cadastro simples."
      codigo={CODIGO}
      passos={PASSOS}
      Estado={Estado}
    />
  )
}
