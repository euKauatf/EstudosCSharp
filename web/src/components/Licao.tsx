import { Children, isValidElement, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useComparacoesFrontend } from '../preferencias.ts'
import Codigo, { normalizarLinguagem } from './Codigo.tsx'

// A lição de cada dia é escrita em Markdown (pasta licoes/). Além do Markdown normal, ela aceita caixas:
//
//   :::frontend Título opcional
//   texto em Markdown...
//   :::
//
// Tipos: frontend, atencao, dica, curso, resumo, pratica.
// As caixas frontend são opcionais: o texto principal nunca depende delas, e o leitor pode escondê-las.

export const ICONE_FRONTEND = 'M4 5h16v11H4zm-2 13h20v2H2zM8 9l-2 2 2 2 1-1-1-1 1-1zm8 0-1 1 1 1-1 1 1 1 2-2z'

const CAIXAS: Record<string, { rotulo: string; classe: string; icone: string }> = {
  frontend: {
    rotulo: 'Para quem vem do frontend',
    classe: 'border-sky-500 bg-sky-500/10',
    icone: ICONE_FRONTEND,
  },
  atencao: {
    rotulo: 'Cuidado',
    classe: 'border-rose-500 bg-rose-500/10',
    icone: 'M12 2 1 21h22zm-1 7h2v6h-2zm0 8h2v2h-2z',
  },
  dica: {
    rotulo: 'Dica',
    classe: 'border-amber-500 bg-amber-500/10',
    icone: 'M9 21h6v-1H9zm3-19a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z',
  },
  curso: {
    rotulo: 'No curso do Macoratti',
    classe: 'border-violet-500 bg-violet-500/10',
    icone: 'M12 3 1 9l11 6 9-4.9V17h2V9zM5 13.2v4L12 21l7-3.8v-4L12 17z',
  },
  resumo: {
    rotulo: 'Resumindo',
    classe: 'border-emerald-500 bg-emerald-500/10',
    icone: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
  },
  pratica: {
    rotulo: 'Faça junto',
    classe: 'border-destaque bg-destaque-claro',
    icone: 'M3 17.2V21h3.8l11-11-3.8-3.8zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.8 3.8z',
  },
}

const COR_ROTULO: Record<string, string> = {
  frontend: 'text-sky-700 escuro:text-sky-300',
  atencao: 'text-rose-700 escuro:text-rose-300',
  dica: 'text-amber-700 escuro:text-amber-300',
  curso: 'text-violet-700 escuro:text-violet-300',
  resumo: 'text-emerald-700 escuro:text-emerald-300',
  pratica: 'text-destaque',
}

type Pedaco = { tipo: 'md'; texto: string } | { tipo: 'caixa'; caixa: string; titulo: string; texto: string }

// Separa o Markdown em trechos normais e caixas (:::tipo ... :::), ignorando o que estiver dentro de ```.
function separar(md: string): Pedaco[] {
  const pedacos: Pedaco[] = []
  let atual: string[] = []
  let caixa: { caixa: string; titulo: string; linhas: string[] } | null = null
  let emCodigo = false

  for (const linha of md.split('\n')) {
    if (linha.trimStart().startsWith('```')) emCodigo = !emCodigo
    const abre: RegExpMatchArray | null = !emCodigo && !caixa ? linha.match(/^:::(\w+)\s*(.*)$/) : null
    if (abre) {
      if (atual.length) pedacos.push({ tipo: 'md', texto: atual.join('\n') })
      atual = []
      caixa = { caixa: abre[1], titulo: abre[2].trim(), linhas: [] }
    } else if (!emCodigo && caixa && linha.trim() === ':::') {
      pedacos.push({ tipo: 'caixa', caixa: caixa.caixa, titulo: caixa.titulo, texto: caixa.linhas.join('\n') })
      caixa = null
    } else if (caixa) {
      caixa.linhas.push(linha)
    } else {
      atual.push(linha)
    }
  }
  if (caixa) atual.push(...caixa.linhas)
  if (atual.length) pedacos.push({ tipo: 'md', texto: atual.join('\n') })
  return pedacos
}

export const slug = (texto: string) =>
  'sec-' +
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

function textoDe(no: ReactNode): string {
  if (typeof no === 'string' || typeof no === 'number') return String(no)
  if (Array.isArray(no)) return no.map(textoDe).join('')
  if (isValidElement<{ children?: ReactNode }>(no)) return textoDe(no.props.children)
  return ''
}

// Títulos de nível 2 (## ...) viram o índice da lição.
export function titulosDaLicao(md: string) {
  const titulos: string[] = []
  let emCodigo = false
  for (const linha of md.split('\n')) {
    if (linha.trimStart().startsWith('```')) emCodigo = !emCodigo
    const m = !emCodigo && linha.match(/^## (.+)$/)
    if (m) titulos.push(m[1].replace(/[`*]/g, '').trim())
  }
  return titulos
}

const componentes: Components = {
  h2: ({ children }) => (
    <h3
      id={slug(textoDe(children))}
      className="scroll-mt-28 pt-8 font-display text-[1.75rem] leading-tight font-bold tracking-tight text-texto first:pt-0"
    >
      {children}
    </h3>
  ),
  h3: ({ children }) => <h4 className="pt-4 font-display text-xl font-bold text-texto">{children}</h4>,
  h4: ({ children }) => <h5 className="pt-2 font-display text-lg font-semibold text-texto">{children}</h5>,
  p: ({ children }) => <p className="text-lg leading-[1.75] text-texto/90">{children}</p>,
  ul: ({ children }) => <ul className="list-disc space-y-2 pl-6 text-lg leading-[1.7] text-texto/90 marker:text-destaque">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal space-y-2 pl-6 text-lg leading-[1.7] text-texto/90 marker:font-mono marker:text-destaque">{children}</ol>,
  li: ({ children }) => <li className="pl-1">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-texto">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-destaque underline decoration-destaque/30 underline-offset-4 hover:decoration-destaque"
    >
      {children}
    </a>
  ),
  hr: () => <hr className="border-borda" />,
  blockquote: ({ children }) => (
    <blockquote className="space-y-3 border-l-4 border-borda pl-5 text-suave italic">{children}</blockquote>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto rounded-xl border border-borda bg-superficie shadow-sm">
      <table className="w-full border-collapse text-left text-[0.95rem]">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-destaque-claro text-texto">{children}</thead>,
  th: ({ children }) => <th className="px-4 py-2.5 font-semibold">{children}</th>,
  td: ({ children }) => <td className="border-t border-borda px-4 py-2.5 align-top leading-relaxed text-texto/90">{children}</td>,
  pre: ({ children }) => <>{children}</>,
  code: ({ className, children, node }) => {
    const linguagem = className?.match(/language-([\w#+-]+)/)?.[1]
    const texto = String(Children.toArray(children).join('')).replace(/\n$/, '')
    if (!linguagem && !texto.includes('\n')) {
      return (
        <code className="rounded bg-destaque-claro px-1.5 py-0.5 font-mono text-[0.88em] text-texto">{children}</code>
      )
    }
    const meta = (node?.data as { meta?: string } | undefined)?.meta
    const lang = normalizarLinguagem(linguagem ?? 'texto')
    return (
      <div className="not-prose">
        <Codigo codigo={texto} linguagem={lang} titulo={meta || undefined} />
      </div>
    )
  },
}

function Markdown({ texto }: { texto: string }) {
  return (
    <div className="space-y-5">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={componentes}>
        {texto}
      </ReactMarkdown>
    </div>
  )
}

function Caixa({ caixa, titulo, texto }: { caixa: string; titulo: string; texto: string }) {
  const c = CAIXAS[caixa] ?? CAIXAS.dica
  return (
    <aside className={`space-y-3 rounded-xl border-l-4 px-5 py-4 ${c.classe}`}>
      <p className={`flex items-center gap-2 text-sm font-semibold tracking-wide uppercase ${COR_ROTULO[caixa] ?? ''}`}>
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
          <path d={c.icone} />
        </svg>
        {c.rotulo}
        {titulo && <span className="font-display text-base font-bold tracking-normal text-texto normal-case">· {titulo}</span>}
      </p>
      <div className="[&_p]:text-base [&_li]:text-base [&_ul]:text-base [&_ol]:text-base">
        <Markdown texto={texto} />
      </div>
    </aside>
  )
}

export default function Licao({ texto }: { texto: string }) {
  const mostrarFrontend = useComparacoesFrontend()
  const pedacos = separar(texto).filter((p) => mostrarFrontend || p.tipo === 'md' || p.caixa !== 'frontend')
  return (
    <div className="space-y-6">
      {pedacos.map((p, i) =>
        p.tipo === 'md' ? <Markdown key={i} texto={p.texto} /> : <Caixa key={i} caixa={p.caixa} titulo={p.titulo} texto={p.texto} />,
      )}
    </div>
  )
}
