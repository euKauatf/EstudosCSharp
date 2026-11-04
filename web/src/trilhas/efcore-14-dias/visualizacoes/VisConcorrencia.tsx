import Visualizador, { Caixa, Etiqueta, Sql, type Passo } from '../../../components/visualizacao/Visualizador.tsx'

const CODIGO = `var os = await db.OrdensServico.FindAsync(42);
os.Cancelar();   // Ana, no balcão
os.Concluir();   // Bruno, na oficina
await db.SaveChangesAsync();

// sem token de concorrência, o UPDATE é:
UPDATE OrdensServico SET Status = @p0 WHERE Id = @p1;

// com [Timestamp] public byte[] RowVersion { get; private set; }
UPDATE OrdensServico SET Status = @p0
WHERE Id = @p1 AND RowVersion = @p2;   -- a versão que EU li`

interface Copia {
  status: string
  versao: string
  nota?: string
}

interface Estado {
  modo: 'sem token' | 'com RowVersion'
  ana: Copia | null
  bruno: Copia | null
  banco: Copia
  sql: string | null
  alerta?: { texto: string; cor: 'verde' | 'vermelho' | 'amarelo' }
}

const V1 = '0x07D1'
const V2 = '0x07D2'
const LIDA: Copia = { status: 'EmExecucao', versao: V1 }

const SEM_TOKEN = (status: string) => `UPDATE [OrdensServico] SET [Status] = '${status}'
WHERE [Id] = 42;`
const COM_TOKEN = (status: string, versao: string) => `UPDATE [OrdensServico] SET [Status] = '${status}'
OUTPUT INSERTED.[RowVersion]
WHERE [Id] = 42 AND [RowVersion] = ${versao};`

const PASSOS: Passo<Estado>[] = [
  {
    linha: 0,
    texto: '10h00: a Ana abre a OS 42. A cópia dela, na memória, diz EmExecucao.',
    estado: { modo: 'sem token', ana: LIDA, bruno: null, banco: { status: 'EmExecucao', versao: V1 }, sql: null },
  },
  {
    linha: 0,
    texto: '10h01: o Bruno abre a mesma OS em outro aparelho. Outra requisição, outro contexto, outra cópia, também EmExecucao.',
    estado: { modo: 'sem token', ana: LIDA, bruno: LIDA, banco: { status: 'EmExecucao', versao: V1 }, sql: null },
  },
  {
    linha: 1,
    texto: '10h02: a Ana cancela. O domínio confere a cópia dela: EmExecucao pode ser cancelada. Ok.',
    estado: { modo: 'sem token', ana: { ...LIDA, status: 'Cancelada', nota: 'regra conferida' }, bruno: LIDA, banco: { status: 'EmExecucao', versao: V1 }, sql: null },
  },
  {
    linha: 6,
    texto: 'Ela salva. Sem token de concorrência, o UPDATE só olha o Id. O banco passa a dizer Cancelada.',
    estado: { modo: 'sem token', ana: { ...LIDA, status: 'Cancelada' }, bruno: LIDA, banco: { status: 'Cancelada', versao: V1 }, sql: SEM_TOKEN('Cancelada') },
  },
  {
    linha: 2,
    texto: '10h03: o Bruno conclui. O domínio confere a cópia DELE, carregada às 10h01: EmExecucao pode ser concluída. A regra foi cumprida... sobre dados velhos.',
    estado: {
      modo: 'sem token',
      ana: { ...LIDA, status: 'Cancelada' },
      bruno: { ...LIDA, status: 'Concluida', nota: 'cópia desatualizada' },
      banco: { status: 'Cancelada', versao: V1 },
      sql: null,
    },
  },
  {
    linha: 6,
    texto: 'O UPDATE do Bruno também só olha o Id, e passa. O cancelamento da Ana sumiu, e uma OS cancelada "mudou de status". Ninguém foi avisado: é o lost update.',
    estado: {
      modo: 'sem token',
      ana: { ...LIDA, status: 'Cancelada', nota: 'acha que cancelou' },
      bruno: { ...LIDA, status: 'Concluida' },
      banco: { status: 'Concluida', versao: V1 },
      sql: SEM_TOKEN('Concluida'),
      alerta: { texto: 'cancelamento perdido', cor: 'vermelho' },
    },
  },
  {
    linha: 8,
    texto: 'De volta às 10h01, agora com uma coluna RowVersion. As duas cópias guardam a versão que leram: 0x07D1.',
    estado: { modo: 'com RowVersion', ana: LIDA, bruno: LIDA, banco: { status: 'EmExecucao', versao: V1 }, sql: null },
  },
  {
    linha: 10,
    texto: 'A Ana cancela e salva. O WHERE confere a versão: ainda é 0x07D1, então 1 linha é afetada. O banco muda a versão sozinho para 0x07D2.',
    estado: {
      modo: 'com RowVersion',
      ana: { status: 'Cancelada', versao: V2 },
      bruno: LIDA,
      banco: { status: 'Cancelada', versao: V2 },
      sql: COM_TOKEN('Cancelada', V1),
      alerta: { texto: '1 linha afetada', cor: 'verde' },
    },
  },
  {
    linha: 10,
    texto: 'O Bruno conclui e salva com a versão que ele leu, 0x07D1. Nenhuma linha tem mais essa versão: 0 linhas afetadas. O EF lança DbUpdateConcurrencyException e nada é gravado.',
    estado: {
      modo: 'com RowVersion',
      ana: { status: 'Cancelada', versao: V2 },
      bruno: { ...LIDA, status: 'Concluida', nota: 'não gravado' },
      banco: { status: 'Cancelada', versao: V2 },
      sql: COM_TOKEN('Concluida', V1),
      alerta: { texto: '0 linhas → DbUpdateConcurrencyException → 409', cor: 'amarelo' },
    },
  },
  {
    linha: 2,
    texto: 'A tela do Bruno mostra "a OS foi alterada por outra pessoa" e recarrega: Cancelada. Ele tenta concluir de novo, e agora o domínio decide com o dado atual e recusa. A regra voltou a valer.',
    estado: {
      modo: 'com RowVersion',
      ana: { status: 'Cancelada', versao: V2 },
      bruno: { status: 'Cancelada', versao: V2, nota: 'recarregou; Concluir recusado pela regra' },
      banco: { status: 'Cancelada', versao: V2 },
      sql: null,
      alerta: { texto: 'nenhuma atualização perdida', cor: 'verde' },
    },
  },
]

function Pessoa({ titulo, copia, destaque }: { titulo: string; copia: Copia | null; destaque?: boolean }) {
  return (
    <Caixa titulo={titulo} destaque={destaque}>
      {copia ? (
        <div className="space-y-1">
          <p className="font-semibold">{copia.status}</p>
          <p className="font-mono text-xs text-suave">versão {copia.versao}</p>
          {copia.nota && <p className="text-xs text-suave italic">{copia.nota}</p>}
        </div>
      ) : (
        <p className="text-sm text-suave">ainda não abriu</p>
      )}
    </Caixa>
  )
}

function Estado({ estado }: { estado: Estado }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Etiqueta texto={estado.modo} cor={estado.modo === 'sem token' ? 'cinza' : 'azul'} />
        {estado.alerta && <Etiqueta texto={estado.alerta.texto} cor={estado.alerta.cor} />}
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <Pessoa titulo="cópia da Ana" copia={estado.ana} />
        <Pessoa titulo="banco · OS 42" copia={estado.banco} destaque />
        <Pessoa titulo="cópia do Bruno" copia={estado.bruno} />
      </div>
      <Sql texto={estado.sql} vazio="nada enviado neste passo" />
    </div>
  )
}

export default function VisConcorrencia() {
  return (
    <Visualizador
      titulo="Lost update e o RowVersion"
      descricao="A Ana e o Bruno alteram a mesma OS ao mesmo tempo. Primeiro sem token de concorrência, depois com."
      codigo={CODIGO}
      passos={PASSOS}
      Estado={Estado}
    />
  )
}
