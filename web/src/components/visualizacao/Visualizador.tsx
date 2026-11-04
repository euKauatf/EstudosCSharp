import { useEffect, useState, type ComponentType, type KeyboardEvent, type ReactNode } from 'react'
import { colorir } from '../Codigo.tsx'

const ICONES = {
  inicio: 'M6 5h2v14H6zm3.5 7L18 5v14z',
  voltar: 'M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z',
  avancar: 'M8.6 16.6 10 18l6-6-6-6-1.4 1.4 4.6 4.6z',
  tocar: 'M8 5v14l11-7z',
  pausar: 'M6 5h4v14H6zm8 0h4v14h-4z',
}

function Icone({ nome }: { nome: keyof typeof ICONES }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
      <path d={ICONES[nome]} />
    </svg>
  )
}

interface BotaoProps {
  onClick: () => void
  disabled?: boolean
  titulo: string
  principal?: boolean
  children: ReactNode
}

function Botao({ onClick, disabled, titulo, children, principal }: BotaoProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={titulo}
      aria-label={titulo}
      className={`flex h-9 min-w-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
        principal
          ? 'bg-destaque text-sobre-destaque hover:bg-destaque-forte'
          : 'border border-borda bg-superficie text-texto hover:border-destaque'
      }`}
    >
      {children}
    </button>
  )
}

export interface Passo<E> {
  linha: number // começa em 0; -1 = nenhuma linha acesa
  texto: string
  estado: E
}

interface Props<E> {
  titulo: string
  descricao?: string
  rotuloCodigo?: string
  linguagem?: string
  codigo: string
  passos: Passo<E>[]
  Estado: ComponentType<{ estado: E }>
}

// Mostra um código rodando passo a passo: a linha atual acesa em cima e o "estado" desenhado embaixo.
export default function Visualizador<E>({
  titulo,
  descricao,
  rotuloCodigo = 'C#',
  linguagem = 'csharp',
  codigo,
  passos,
  Estado,
}: Props<E>) {
  const [atual, setAtual] = useState(0)
  const [tocando, setTocando] = useState(false)
  const ultimo = passos.length - 1
  const passo = passos[atual]
  const linhas = codigo.split('\n')

  useEffect(() => {
    if (!tocando) return
    if (atual >= ultimo) {
      setTocando(false)
      return
    }
    const t = setTimeout(() => setAtual((a) => a + 1), 2200)
    return () => clearTimeout(t)
  }, [tocando, atual, ultimo])

  const ir = (n: number) => {
    setTocando(false)
    setAtual(Math.max(0, Math.min(ultimo, n)))
  }

  // setas do teclado controlam o visualizador quando o foco está nele
  const teclas = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      ir(atual + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      ir(atual - 1)
    }
  }

  return (
    <div data-sem-atalho onKeyDown={teclas} className="overflow-hidden rounded-2xl border border-borda bg-superficie shadow-sm">
      <div className="border-b border-borda px-5 py-4 sm:px-6">
        <h3 className="font-display text-xl font-bold text-texto">{titulo}</h3>
        {descricao && <p className="mt-1 text-suave">{descricao}</p>}
      </div>

      <div>
        {/* código com a linha atual acesa */}
        <div className="border-b border-codigo-borda bg-codigo py-4">
          <p className="mb-2 px-5 font-mono text-xs text-[#9a9db0]">{rotuloCodigo}</p>
          <pre className="overflow-x-auto font-mono text-[0.8rem] leading-[1.9] text-[#e8e8f0]">
            {linhas.map((l, i) => (
              <div
                key={i}
                className={`relative flex pr-5 transition-colors duration-300 ${i === passo.linha ? 'bg-white/[0.09]' : ''}`}
              >
                <span
                  className={`absolute inset-y-0 left-0 w-1 transition-colors duration-300 ${
                    i === passo.linha ? 'bg-destaque' : 'bg-transparent'
                  }`}
                />
                <span className="w-10 shrink-0 pr-3 text-right text-[#5c5f72] select-none">{i + 1}</span>
                {/* linha vazia ganha um espaço para não perder a altura */}
                <code>{l === '' ? ' ' : colorir(l, linguagem)}</code>
              </div>
            ))}
          </pre>
        </div>

        {/* estado do programa neste passo */}
        <div className="flex min-h-64 flex-col gap-4 p-5 sm:p-6">
          <div className="flex-1">
            <Estado estado={passo.estado} />
          </div>
          <p key={atual} className="entrada rounded-xl border-l-4 border-destaque bg-destaque-claro px-4 py-3 leading-relaxed text-texto">
            {passo.texto}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-borda px-5 py-3 sm:px-6">
        <Botao onClick={() => ir(0)} disabled={atual === 0} titulo="Voltar ao começo">
          <Icone nome="inicio" />
        </Botao>
        <Botao onClick={() => ir(atual - 1)} disabled={atual === 0} titulo="Passo anterior">
          <Icone nome="voltar" />
        </Botao>
        <Botao
          principal
          onClick={() => {
            if (atual >= ultimo) setAtual(0)
            setTocando((t) => !t)
          }}
          titulo={tocando ? 'Pausar' : 'Rodar sozinho'}
        >
          <Icone nome={tocando ? 'pausar' : 'tocar'} />
          <span className="hidden sm:inline">{tocando ? 'Pausar' : 'Rodar'}</span>
        </Botao>
        <Botao onClick={() => ir(atual + 1)} disabled={atual === ultimo} titulo="Próximo passo">
          <span className="hidden sm:inline">Próximo</span>
          <Icone nome="avancar" />
        </Botao>
        <input
          type="range"
          min={0}
          max={ultimo}
          value={atual}
          onChange={(e) => ir(Number(e.target.value))}
          aria-label="Escolher passo"
          className="mx-2 min-w-24 flex-1 accent-destaque"
        />
        <span className="font-mono text-sm text-suave">
          {atual + 1}/{passos.length}
        </span>
      </div>
    </div>
  )
}

// Peças reaproveitadas pelos desenhos de estado

export function Caixa({ titulo, children, destaque }: { titulo: string; children: ReactNode; destaque?: boolean }) {
  return (
    <div
      className={`rounded-xl border px-3 py-2.5 transition-colors duration-300 ${
        destaque ? 'border-destaque bg-destaque-claro' : 'border-borda bg-fundo'
      }`}
    >
      <p className="font-mono text-xs text-suave">{titulo}</p>
      <div className="mt-1 text-texto">{children}</div>
    </div>
  )
}

export function Sql({ texto, vazio = 'nenhum comando enviado ainda' }: { texto?: string | null; vazio?: string }) {
  return (
    <div className="rounded-lg bg-codigo px-4 py-3 font-mono text-[0.78rem] leading-relaxed text-[#e8e8f0]">
      <p className="mb-1 text-xs text-[#9a9db0]">SQL enviado ao banco</p>
      {texto ? (
        <pre className="overflow-x-auto whitespace-pre-wrap">{colorir(texto, 'sql')}</pre>
      ) : (
        <p className="text-[#5c5f72] italic">{vazio}</p>
      )}
    </div>
  )
}

export function Etiqueta({ texto, cor }: { texto: string; cor: 'verde' | 'amarelo' | 'vermelho' | 'azul' | 'cinza' }) {
  const cores = {
    verde: 'bg-emerald-500/15 text-emerald-700 escuro:text-emerald-300',
    amarelo: 'bg-amber-500/15 text-amber-700 escuro:text-amber-300',
    vermelho: 'bg-rose-500/15 text-rose-700 escuro:text-rose-300',
    azul: 'bg-sky-500/15 text-sky-700 escuro:text-sky-300',
    cinza: 'bg-borda/60 text-suave',
  }
  return <span className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${cores[cor]}`}>{texto}</span>
}
