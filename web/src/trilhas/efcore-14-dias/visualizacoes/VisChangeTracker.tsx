import Visualizador, { Caixa, Etiqueta, Sql, type Passo } from '../../../components/visualizacao/Visualizador.tsx'

const CODIGO = `var livro = db.Livros.Find(1)!;
livro.Preco = 59.90m;

var novo = new Livro { Titulo = "Iracema", AutorId = 2 };
db.Livros.Add(novo);

var velho = db.Livros.Find(7)!;
db.Livros.Remove(velho);

db.SaveChanges();`

type EstadoEntidade = 'Detached' | 'Unchanged' | 'Added' | 'Modified' | 'Deleted'

interface Entidade {
  nome: string
  estado: EstadoEntidade
  detalhe?: string
}

interface Estado {
  entidades: Entidade[]
  sql: string | null
}

const COR = {
  Detached: 'cinza',
  Unchanged: 'azul',
  Added: 'verde',
  Modified: 'amarelo',
  Deleted: 'vermelho',
} as const

const L1 = { nome: 'Livro 1 · Dom Casmurro', estado: 'Unchanged', detalhe: 'foto: Preco = 49,90' } satisfies Entidade
const L1_ALTERADO = { ...L1, detalhe: 'foto: 49,90 · atual: 59,90' } satisfies Entidade
const L1_MODIFICADO = { ...L1, estado: 'Modified', detalhe: 'Preco: 49,90 → 59,90' } satisfies Entidade
const NOVO = { nome: 'Livro novo · Iracema', estado: 'Detached', detalhe: 'só existe na variável' } satisfies Entidade
const NOVO_ADD = { nome: 'Livro novo · Iracema', estado: 'Added', detalhe: 'Id temporário: -2147482647' } satisfies Entidade
const L7 = { nome: 'Livro 7 · A Moreninha', estado: 'Unchanged' } satisfies Entidade
const L7_DEL = { ...L7, estado: 'Deleted' } satisfies Entidade

const SELECT = (id: number) => `SELECT TOP(1) [l].[Id], [l].[AutorId], [l].[Preco], [l].[Titulo]
FROM [Livros] AS [l]
WHERE [l].[Id] = @p_${id}`

const SAVE = `-- uma transação, um lote
INSERT INTO [Livros] ([AutorId], [Preco], [Titulo])
OUTPUT INSERTED.[Id] VALUES (@p0, @p1, @p2);
UPDATE [Livros] SET [Preco] = @p3 WHERE [Id] = @p4;
DELETE FROM [Livros] WHERE [Id] = @p5;`

const PASSOS: Passo<Estado>[] = [
  {
    linha: 0,
    texto: 'Find não achou o livro 1 no caderninho, então foi ao banco. O livro volta Unchanged, e o contexto guarda uma foto dos valores originais.',
    estado: { entidades: [L1], sql: SELECT(1) },
  },
  {
    linha: 1,
    texto: 'Alterar a propriedade é só C#: nenhum aviso chega ao contexto. O objeto mudou, mas a anotação ainda diz Unchanged.',
    estado: { entidades: [L1_ALTERADO], sql: null },
  },
  {
    linha: 1,
    texto: 'Quando alguém pergunta o que mudou (Entry, SaveChanges...), roda o DetectChanges: compara a foto com o valor atual e marca Modified, só na propriedade Preco.',
    estado: { entidades: [L1_MODIFICADO], sql: null },
  },
  {
    linha: 3,
    texto: 'Um objeto criado com new é Detached: o contexto não sabe que ele existe. Se parássemos aqui, o SaveChanges não gravaria nada dele.',
    estado: { entidades: [L1_MODIFICADO, NOVO], sql: null },
  },
  {
    linha: 4,
    texto: 'Add põe o livro no caderninho como Added, com uma chave temporária. Nada foi ao banco ainda.',
    estado: { entidades: [L1_MODIFICADO, NOVO_ADD], sql: null },
  },
  {
    linha: 6,
    texto: 'Outro Find, outro SELECT. O livro 7 entra Unchanged.',
    estado: { entidades: [L1_MODIFICADO, NOVO_ADD, L7], sql: SELECT(7) },
  },
  {
    linha: 7,
    texto: 'Remove só muda a anotação para Deleted. A linha continua no banco até o SaveChanges.',
    estado: { entidades: [L1_MODIFICADO, NOVO_ADD, L7_DEL], sql: null },
  },
  {
    linha: 9,
    texto: 'SaveChanges lê o caderninho e gera um comando por anotação: INSERT para Added, UPDATE só do Preco para Modified, DELETE para Deleted. Tudo numa transação.',
    estado: { entidades: [L1_MODIFICADO, NOVO_ADD, L7_DEL], sql: SAVE },
  },
  {
    linha: 9,
    texto: 'Deu certo: o caderninho é atualizado. Modified e Added viram Unchanged (o novo ganhou o Id real), e o Deleted sai do contexto como Detached. Retorno: 3 linhas afetadas.',
    estado: {
      entidades: [
        { ...L1, detalhe: 'nova foto: Preco = 59,90' },
        { nome: 'Livro 12 · Iracema', estado: 'Unchanged', detalhe: 'Id gerado pelo banco' },
        { ...L7, estado: 'Detached', detalhe: 'apagado do banco e esquecido' },
      ],
      sql: SAVE,
    },
  },
]

function Linha({ e }: { e: Entidade }) {
  return (
    <li className="entrada flex flex-wrap items-center gap-x-3 gap-y-1 py-1">
      <Etiqueta texto={e.estado} cor={COR[e.estado]} />
      <span className="font-medium">{e.nome}</span>
      {e.detalhe && <span className="font-mono text-xs text-suave">{e.detalhe}</span>}
    </li>
  )
}

function Estado({ estado }: { estado: Estado }) {
  const dentro = estado.entidades.filter((e) => e.estado !== 'Detached')
  const fora = estado.entidades.filter((e) => e.estado === 'Detached')
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <Caixa titulo="ChangeTracker (o caderninho)" destaque>
          {dentro.length ? (
            <ul>
              {dentro.map((e) => (
                <Linha key={e.nome} e={e} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-suave">vazio</p>
          )}
        </Caixa>
        <Caixa titulo="fora do contexto">
          {fora.length ? (
            <ul>
              {fora.map((e) => (
                <Linha key={e.nome} e={e} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-suave">nada</p>
          )}
        </Caixa>
      </div>
      <Sql texto={estado.sql} vazio="nenhum comando neste passo" />
    </div>
  )
}

export default function VisChangeTracker() {
  return (
    <Visualizador
      titulo="Os estados no caderninho do contexto"
      descricao="Três livros: um alterado, um novo e um apagado. Veja a anotação de cada um mudar até o SaveChanges."
      codigo={CODIGO}
      passos={PASSOS}
      Estado={Estado}
    />
  )
}
