import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import Dia from './components/Dia.tsx'
import Glossario from './components/Glossario.tsx'
import Inicio from './components/Inicio.tsx'
import Liquido from './components/Liquido.tsx'
import { ICONE_FRONTEND } from './components/Licao.tsx'
import Login from './components/Login.tsx'
import Resumo from './components/Resumo.tsx'
import { alternarComparacoesFrontend, useComparacoesFrontend } from './preferencias.ts'
import { useProgresso } from './progresso.ts'
import { useSessao } from './sessao.ts'
import { pctDia } from './status.ts'
import type { Tema, Usuario } from './tipos.ts'
import { trilhaAtiva as trilha } from './trilhas/index.ts'

const CHAVE_MENU = 'estudos-csharp:menu-recolhido'

// cor do ícone da aba em cada tema (as mesmas de --destaque no index.css)
const CORES_TEMA: Record<Tema, [string, string]> = {
  branco: ['#3b4fd8', '#ffffff'],
  rosa: ['#bf1f63', '#ffffff'],
  preto: ['#a6e33f', '#0b0b0c'],
}

type Pagina = 'inicio' | 'dia' | 'resumo' | 'glossario'

interface Rota {
  pagina: Pagina
  dia?: number
  alvo?: string | null
}

// Rotas pelo hash da URL: #dia-2, #dia-2/licao, #dia-2/t-d2-entidades (abre o dia já no item), #resumo, #glossario
function lerRota(): Rota {
  const h = window.location.hash.slice(1)
  const dia = h.match(/^dia-(\d+)(?:\/([a-z0-9-]+))?$/)
  if (dia) return { pagina: 'dia', dia: Number(dia[1]), alvo: dia[2] ?? null }
  if (h === 'resumo' || h === 'glossario') return { pagina: h }
  return { pagina: 'inicio' }
}

function lerMenuRecolhido() {
  try {
    return localStorage.getItem(CHAVE_MENU) === '1'
  } catch {
    return false
  }
}

function trocarIcone(tema: Tema) {
  const [fundo, texto] = CORES_TEMA[tema] ?? CORES_TEMA.branco
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="${fundo}"/><text x="16" y="21.5" font-family="monospace" font-size="14" font-weight="700" fill="${texto}" text-anchor="middle">C#</text></svg>`
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (link) link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export default function App() {
  const sessao = useSessao()
  const tema = sessao.usuario?.tema ?? 'branco'

  // Cada usuário tem o próprio tema; useLayoutEffect aplica antes da pintura, sem piscar o tema errado.
  useLayoutEffect(() => {
    document.documentElement.dataset.tema = tema
    trocarIcone(tema)
  }, [tema])

  if (sessao.carregando) {
    return (
      <div className="fundo-decorado flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
        <Liquido pct={50} tamanho={72} borda={8} />
        {sessao.acordando && (
          <div className="entrada max-w-sm space-y-1">
            <p className="font-display text-xl font-bold text-texto">Procurando a API…</p>
            <p className="text-suave">
              Se ela estiver rodando no seu computador, confira o terminal da pasta <code className="font-mono">api</code>. Se estiver
              hospedada, ela pode estar acordando: leva até um minuto.
            </p>
          </div>
        )}
      </div>
    )
  }

  if (!sessao.usuario) return <Login titulo={trilha.titulo} onEntrar={sessao.entrar} />
  // key: ao trocar de usuário, tudo é recarregado do zero
  return (
    <Guia
      key={sessao.usuario.login}
      usuario={sessao.usuario}
      onSair={sessao.sair}
      onTema={sessao.trocarTema}
      aoExpirar={sessao.expirou}
    />
  )
}

const ICONES = {
  inicio: 'M10 2.5 2 9v8.5h5.5v-5h5v5H18V9z',
  resumo: 'M4 3h12v2H4zm0 4h12v2H4zm0 4h8v2H4zm0 4h8v2H4zm10.6-1.4 1.4-1.4 1.6 1.6 3-3 1.4 1.4-4.4 4.4z',
  glossario: 'M4 2h10l3 3v13H4zm2 4v2h8V6zm0 4v2h8v-2zm0 4v2h5v-2z',
}

function Icone({ nome }: { nome: keyof typeof ICONES }) {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4 fill-current" aria-hidden>
      <path d={ICONES[nome]} />
    </svg>
  )
}

interface ItemMenuProps {
  ativo: boolean
  recolhido: boolean
  titulo: string
  onClick: () => void
  icone: ReactNode
  children: ReactNode
}

function ItemMenu({ ativo, recolhido, titulo, onClick, icone, children }: ItemMenuProps) {
  return (
    <button
      onClick={onClick}
      title={titulo}
      aria-current={ativo ? 'page' : undefined}
      className={`flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-left transition-colors ${
        ativo ? 'bg-destaque-claro' : 'hover:bg-superficie'
      }`}
    >
      <span className={`flex w-6 shrink-0 justify-center ${ativo ? 'text-destaque' : 'text-texto'}`}>{icone}</span>
      <span className={`min-w-0 transition-opacity ${recolhido ? 'opacity-0' : ''}`}>
        <span className={`block truncate text-sm ${ativo ? 'font-semibold text-destaque' : 'text-texto'}`}>{children}</span>
      </span>
    </button>
  )
}

function SeletorTema({ tema, onTema }: { tema: Tema; onTema: (t: Tema) => void }) {
  const temas: Tema[] = ['branco', 'rosa', 'preto']
  return (
    <div role="radiogroup" aria-label="Tema" className="flex items-center gap-1.5">
      {temas.map((t) => (
        <button
          key={t}
          role="radio"
          aria-checked={t === tema}
          aria-label={`Tema ${t}`}
          title={`Tema ${t}`}
          onClick={() => onTema(t)}
          className={`h-5 w-5 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ${
            t === tema ? 'border-texto' : 'border-borda'
          }`}
          style={{ background: CORES_TEMA[t][0] }}
        />
      ))}
    </div>
  )
}

// Liga e desliga as caixas "Para quem vem do frontend" das lições e do glossário.
// Fica no topo (e não no menu lateral) para aparecer também no celular.
function BotaoFrontend() {
  const ligado = useComparacoesFrontend()
  return (
    <button
      onClick={alternarComparacoesFrontend}
      aria-pressed={ligado}
      aria-label="Comparações com o frontend"
      title={ligado ? 'Esconder as comparações com o frontend' : 'Mostrar as comparações com o frontend'}
      className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium transition-colors ${
        ligado ? 'border-sky-500 bg-sky-500/10 text-sky-700 escuro:text-sky-300' : 'border-borda text-suave hover:text-texto'
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
        <path d={ICONE_FRONTEND} />
      </svg>
      <span className="hidden sm:inline">Front</span>
    </button>
  )
}

interface GuiaProps {
  usuario: Usuario
  onSair: () => void
  onTema: (t: Tema) => void
  aoExpirar: () => void
}

function Guia({ usuario, onSair, onTema, aoExpirar }: GuiaProps) {
  const [rota, setRota] = useState(lerRota)
  const [recolhido, setRecolhido] = useState(lerMenuRecolhido)
  const { progresso, erro, alterar } = useProgresso(trilha.id, aoExpirar)
  const dias = trilha.dias

  useEffect(() => {
    const aoMudar = () => setRota(lerRota())
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [])

  // ao trocar de página: vai para o topo, ou direto para o item pedido (lição ou tarefa)
  useEffect(() => {
    if (rota.alvo) {
      const t = setTimeout(() => {
        const el = document.getElementById(rota.alvo!)
        if (!el) return
        el.scrollIntoView({ behavior: 'instant', block: 'start' })
        // pisca a borda da tarefa para o olho achar onde parou
        if (el.tagName === 'ARTICLE') {
          el.classList.remove('realce')
          void el.offsetWidth
          el.classList.add('realce')
        }
      }, 50)
      return () => clearTimeout(t)
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [rota])

  const irPara = (numero: number | null, alvo?: string) => {
    window.location.hash = numero === null ? '' : alvo ? `dia-${numero}/${alvo}` : `dia-${numero}`
  }
  const irParaPagina = (pagina: string) => {
    window.location.hash = pagina
  }

  const indice = rota.pagina === 'dia' ? dias.findIndex((d) => d.numero === rota.dia) : -1
  const dia = indice >= 0 ? dias[indice] : null

  // setas ← → passam de um dia para o outro (fora de campos de texto e do visualizador)
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if ((e.target as HTMLElement).closest?.('input, select, textarea, [data-sem-atalho]')) return
      if (rota.pagina !== 'inicio' && rota.pagina !== 'dia') return

      if (e.key === 'ArrowRight') {
        const proximo = rota.pagina === 'inicio' ? dias[0] : dias[indice + 1]
        if (proximo) irPara(proximo.numero)
      } else if (e.key === 'ArrowLeft' && rota.pagina === 'dia') {
        const anterior = dias[indice - 1]
        irPara(anterior ? anterior.numero : null)
      }
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [rota, indice, dias])

  const alternarMenu = () => {
    setRecolhido((r) => {
      try {
        localStorage.setItem(CHAVE_MENU, r ? '0' : '1')
      } catch {
        // sem armazenamento: só não lembra da preferência
      }
      return !r
    })
  }

  const abasCelular = [
    { chave: 'inicio', rotulo: 'Início', ativo: rota.pagina === 'inicio', ir: () => irPara(null) },
    ...dias.map((d) => ({
      chave: `dia-${d.numero}`,
      rotulo: `Dia ${d.numero}`,
      ativo: dia?.numero === d.numero,
      ir: () => irPara(d.numero),
    })),
    { chave: 'resumo', rotulo: 'Resumo', ativo: rota.pagina === 'resumo', ir: () => irParaPagina('resumo') },
    { chave: 'glossario', rotulo: 'Glossário', ativo: rota.pagina === 'glossario', ir: () => irParaPagina('glossario') },
  ]

  return (
    <div className="fundo-decorado min-h-screen text-texto">
      <a
        href="#conteudo"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('conteudo')?.focus()
        }}
        className="sr-only z-50 rounded-md bg-destaque px-4 py-2 text-sobre-destaque focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>

      <header className="sticky top-0 z-20 border-b border-borda bg-fundo/90 backdrop-blur">
        <div className="flex items-center gap-4 px-4 py-3 sm:px-6">
          <button onClick={() => irPara(null)} className="cursor-pointer font-display text-lg font-bold">
            {trilha.titulo}
          </button>
          <div className="ml-auto flex items-center gap-4 text-sm">
            <BotaoFrontend />
            <SeletorTema tema={usuario.tema} onTema={onTema} />
            <span className="hidden text-suave sm:inline">{usuario.nome}</span>
            <button
              onClick={onSair}
              className="cursor-pointer rounded-md px-2 py-1 text-suave underline-offset-4 hover:text-texto hover:underline"
            >
              Sair
            </button>
          </div>
        </div>
        {/* Abas no celular */}
        <nav className="flex gap-1.5 overflow-x-auto px-4 pb-3 lg:hidden" aria-label="Páginas">
          {abasCelular.map((a) => (
            <button
              key={a.chave}
              onClick={a.ir}
              aria-current={a.ativo ? 'page' : undefined}
              className={`shrink-0 cursor-pointer rounded-md px-3 py-1 text-sm ${
                a.ativo ? 'bg-destaque text-sobre-destaque' : 'text-suave'
              }`}
            >
              {a.rotulo}
            </button>
          ))}
        </nav>
      </header>

      <div className="flex">
        {/* Menu lateral no computador, recolhível */}
        <aside
          className={`hidden shrink-0 border-r border-borda transition-[width] duration-300 ease-out lg:block ${
            recolhido ? 'w-16' : 'w-64'
          }`}
        >
          <nav className="sticky top-14 flex max-h-[calc(100vh-3.5rem)] flex-col gap-1 overflow-x-hidden overflow-y-auto p-3" aria-label="Páginas">
            <button
              onClick={alternarMenu}
              title={recolhido ? 'Expandir menu' : 'Recolher menu'}
              aria-label={recolhido ? 'Expandir menu' : 'Recolher menu'}
              aria-expanded={!recolhido}
              className="mb-2 flex h-8 w-10 shrink-0 cursor-pointer items-center justify-center self-end rounded-md text-suave transition-colors hover:bg-superficie hover:text-texto"
            >
              <svg
                viewBox="0 0 20 20"
                className={`h-4 w-4 fill-current transition-transform duration-300 ${recolhido ? 'rotate-180' : ''}`}
              >
                <path d="M12.7 4.3 7 10l5.7 5.7 1.4-1.4L9.8 10l4.3-4.3z" />
              </svg>
            </button>

            <ItemMenu
              ativo={rota.pagina === 'inicio'}
              recolhido={recolhido}
              titulo="Início"
              onClick={() => irPara(null)}
              icone={<Icone nome="inicio" />}
            >
              Início
            </ItemMenu>

            {dias.map((d) => (
              <ItemMenu
                key={d.numero}
                ativo={dia?.numero === d.numero}
                recolhido={recolhido}
                titulo={`Dia ${d.numero}: ${d.titulo}`}
                onClick={() => irPara(d.numero)}
                icone={<Liquido pct={pctDia(d, progresso)} tamanho={24} borda={14} texto={String(d.numero)} fonte={100} />}
              >
                {d.titulo}
              </ItemMenu>
            ))}

            <div className="my-2 border-t border-borda" />

            <ItemMenu
              ativo={rota.pagina === 'resumo'}
              recolhido={recolhido}
              titulo="Resumo da quinzena"
              onClick={() => irParaPagina('resumo')}
              icone={<Icone nome="resumo" />}
            >
              Resumo da quinzena
            </ItemMenu>
            <ItemMenu
              ativo={rota.pagina === 'glossario'}
              recolhido={recolhido}
              titulo="Glossário"
              onClick={() => irParaPagina('glossario')}
              icone={<Icone nome="glossario" />}
            >
              Glossário
            </ItemMenu>

            {!recolhido && (
              <p className="mt-6 px-2 text-xs leading-relaxed text-suave">
                Dica: use as setas <kbd className="font-mono">←</kbd> <kbd className="font-mono">→</kbd> para trocar de dia.
              </p>
            )}
          </nav>
        </aside>

        <main id="conteudo" tabIndex={-1} className="min-w-0 flex-1 px-4 py-10 outline-none sm:px-8 sm:py-14 lg:px-14">
          <div className="mx-auto max-w-3xl">
            {erro && (
              <p role="alert" className="mb-8 rounded-xl bg-rose-500/10 px-4 py-3 text-rose-700 escuro:text-rose-300">
                {erro}
              </p>
            )}

            {rota.pagina === 'dia' && dia && (
              <Dia
                key={dia.numero}
                dia={dia}
                trilha={trilha}
                progresso={progresso}
                onAlterar={alterar}
                anterior={dias[indice - 1]}
                proximo={dias[indice + 1]}
                irPara={irPara}
              />
            )}
            {rota.pagina === 'resumo' && <Resumo trilha={trilha} progresso={progresso} irPara={irPara} />}
            {rota.pagina === 'glossario' && <Glossario trilha={trilha} irPara={(n) => irPara(n)} />}
            {(rota.pagina === 'inicio' || (rota.pagina === 'dia' && !dia)) && (
              <Inicio usuario={usuario} trilha={trilha} progresso={progresso} irPara={irPara} irParaPagina={irParaPagina} />
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
