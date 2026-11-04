import { contarConcluidos, idLicao, itensDoDia, statusDe } from '../status.ts'
import type { Dia as TipoDia, Progresso, Status, Trilha } from '../tipos.ts'
import Licao, { slug, titulosDaLicao } from './Licao.tsx'
import Liquido from './Liquido.tsx'
import Quiz from './Quiz.tsx'
import Secao from './Secao.tsx'
import Tarefa from './Tarefa.tsx'

export function SeloConcluido() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/15 px-2.5 py-1 text-sm font-medium text-emerald-800 escuro:text-emerald-300">
      <svg viewBox="0 0 20 20" className="h-4 w-4 fill-current" aria-hidden>
        <path d="M7.6 13.2 4.4 10l-1.2 1.2 4.4 4.4 9.2-9.2-1.2-1.2z" />
      </svg>
      Concluído
    </span>
  )
}

export function Assunto({ nome }: { nome: string }) {
  return <span className="rounded-md border border-borda px-2 py-0.5 font-mono text-xs text-suave">{nome}</span>
}

// as âncoras da lição não usam href="#...", porque o hash da URL é a rota do site
const rolarAte = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

function Indice({ titulos }: { titulos: string[] }) {
  return (
    <nav aria-label="Nesta lição" className="rounded-2xl border border-borda bg-superficie p-5 shadow-sm">
      <p className="text-sm font-semibold text-texto">Nesta lição</p>
      <ol className="mt-3 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {titulos.map((t, i) => (
          <li key={t}>
            <button
              onClick={() => rolarAte(slug(t))}
              className="flex cursor-pointer gap-2 text-left text-[0.95rem] leading-snug text-suave hover:text-destaque"
            >
              <span className="font-mono text-xs leading-6 text-destaque">{String(i + 1).padStart(2, '0')}</span>
              {t}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}

interface Props {
  dia: TipoDia
  trilha: Trilha
  progresso: Progresso
  onAlterar: (id: string, status: Status) => void
  anterior?: TipoDia
  proximo?: TipoDia
  irPara: (numero: number | null, item?: string) => void
}

export default function Dia({ dia, trilha, progresso, onAlterar, anterior, proximo, irPara }: Props) {
  const itens = itensDoDia(dia)
  const feitos = contarConcluidos(itens, progresso)
  const Visualizacao = trilha.visualizacoes[dia.numero]
  const licaoLida = statusDe(progresso, idLicao(dia)) === 'Concluido'
  const titulos = titulosDaLicao(dia.licao)
  const tarefasFeitas = contarConcluidos(
    dia.tarefas.map((t) => t.id),
    progresso,
  )

  return (
    <div className="entrada space-y-20 sm:space-y-28">
      <header className="flex items-start justify-between gap-6">
        <div className="min-w-0 space-y-4">
          <p className="flex flex-wrap items-center gap-2 text-sm text-suave">
            <span className="rounded-md bg-destaque px-2.5 py-1 font-mono font-medium text-sobre-destaque">
              Dia {dia.numero}
            </span>
            <Assunto nome={dia.assunto} />
            {feitos === itens.length && <SeloConcluido />}
          </p>
          <h1 className="font-display text-5xl leading-[1.05] font-bold tracking-tight text-texto sm:text-6xl">
            {dia.titulo}
          </h1>
          <p className="font-display text-xl font-medium text-destaque sm:text-2xl">{dia.resumo}</p>
        </div>
        <div className="hidden flex-col items-center gap-1 sm:flex">
          <Liquido pct={(feitos / itens.length) * 100} tamanho={96} texto={`${feitos}/${itens.length}`} borda={6} fonte={44} />
          <span className="text-xs text-suave">itens</span>
        </div>
      </header>

      <div className="-mt-8 space-y-5 text-lg leading-relaxed text-texto/90 sm:-mt-14">
        {dia.intro.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>

      <Secao titulo="Roteiro do dia" subtitulo="Uma sugestão de como dividir as horas. Pausas curtas entre os blocos ajudam mais do que parecem.">
        <ol className="relative space-y-4 border-l-2 border-borda pl-6">
          {dia.roteiro.map((b) => (
            <li key={b.atividade} className="relative">
              <span className="absolute top-1.5 -left-[1.95rem] h-3.5 w-3.5 rounded-full border-2 border-destaque bg-fundo" aria-hidden />
              <p className="font-mono text-sm text-destaque">{b.tempo}</p>
              <p className="leading-relaxed text-texto">{b.atividade}</p>
            </li>
          ))}
        </ol>
      </Secao>

      <Secao titulo="O que estudar hoje" subtitulo="Os conceitos que você precisa dominar no fim do dia.">
        <ol className="grid gap-4 sm:grid-cols-2">
          {dia.estudar.map((item, i) => (
            <li
              key={item}
              className="flex gap-3 rounded-xl border border-borda bg-superficie p-4 leading-snug text-texto shadow-sm transition-colors hover:border-destaque/60"
            >
              <span className="font-mono text-sm font-medium text-destaque">{String(i + 1).padStart(2, '0')}</span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      </Secao>

      {Visualizacao && (
        <Secao
          titulo="Veja funcionando"
          subtitulo="Avance passo a passo e acompanhe o que acontece por dentro. Se algo não fizer sentido agora, volte aqui depois da lição."
        >
          <Visualizacao />
        </Secao>
      )}

      <Secao
        id="licao"
        titulo="A lição"
        subtitulo="Leia com calma, na ordem, com o editor aberto ao lado. Digite os exemplos em vez de copiar: os dedos também aprendem."
      >
        {titulos.length > 2 && <Indice titulos={titulos} />}
        <Licao texto={dia.licao} />
        <div
          className={`flex flex-col gap-4 rounded-2xl border-2 p-5 sm:flex-row sm:items-center sm:justify-between ${
            licaoLida ? 'border-emerald-500/60 bg-emerald-500/10' : 'border-dashed border-borda'
          }`}
        >
          <div>
            <p className="font-display text-xl font-bold text-texto">
              {licaoLida ? 'Lição lida' : 'Chegou até aqui?'}
            </p>
            <p className="text-suave">
              {licaoLida
                ? 'Agora é com o teste rápido e as tarefas do projeto.'
                : 'Marque a lição como lida. Ela conta no seu progresso do dia.'}
            </p>
          </div>
          <button
            onClick={() => onAlterar(idLicao(dia), licaoLida ? 'NaoComecei' : 'Concluido')}
            className={`shrink-0 cursor-pointer rounded-lg px-5 py-2.5 font-medium transition-colors ${
              licaoLida
                ? 'border border-borda bg-superficie text-suave hover:text-texto'
                : 'bg-destaque text-sobre-destaque hover:bg-destaque-forte'
            }`}
          >
            {licaoLida ? 'Desmarcar' : 'Terminei de ler'}
          </button>
        </div>
      </Secao>

      <Secao titulo="Teste rápido" subtitulo="Responda sem consultar. Errar aqui é bom: mostra o que vale reler antes de ir para o código.">
        <Quiz key={dia.numero} perguntas={dia.quiz} />
      </Secao>

      <Secao
        titulo="No curso e na documentação"
        subtitulo="Para quando quiser ver o mesmo assunto de outro jeito. Não é obrigatório: a lição acima é suficiente para as tarefas."
      >
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <p className="text-sm font-semibold text-texto">Aulas do Macoratti (Udemy)</p>
            <ul className="space-y-3">
              {dia.aulas.map((a) => (
                <li key={a.aulas + a.sobre} className="rounded-xl border border-borda bg-superficie p-4 shadow-sm">
                  <p className="font-mono text-sm text-destaque">
                    Seção {a.secao} · aulas {a.aulas}
                  </p>
                  <p className="mt-1 leading-snug text-texto/90">{a.sobre}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-3">
            <p className="text-sm font-semibold text-texto">Documentação oficial</p>
            <ul className="space-y-3">
              {dia.leituras.map((l) => (
                <li key={l.url}>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-start justify-between gap-3 rounded-xl border border-borda bg-superficie p-4 shadow-sm transition-colors hover:border-destaque"
                  >
                    <span className="leading-snug text-texto group-hover:text-destaque">{l.titulo}</span>
                    <svg viewBox="0 0 20 20" className="mt-1 h-3.5 w-3.5 shrink-0 fill-current text-suave">
                      <path d="M11 3h6v6h-2V6.41l-6.3 6.3-1.4-1.42L13.58 5H11V3zM5 5h3v2H5v8h8v-3h2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Secao>

      <Secao
        titulo="Projeto OficinaPro"
        subtitulo="A demanda do dia, do jeito que o cliente passaria. Você escreve todo o código; a dica aponta o caminho, nunca a resposta."
        extra={
          <span className="shrink-0 rounded-md bg-destaque-claro px-2.5 py-1 font-mono text-sm text-destaque">
            {tarefasFeitas} de {dia.tarefas.length}
          </span>
        }
      >
        <div className="space-y-6">
          {dia.tarefas.map((t, i) => (
            <Tarefa
              key={t.id}
              tarefa={t}
              ordem={i + 1}
              status={statusDe(progresso, t.id)}
              onAlterar={(s) => onAlterar(t.id, s)}
            />
          ))}
        </div>
      </Secao>

      <nav className="flex flex-col gap-4 border-t border-borda pt-10 sm:flex-row sm:justify-between">
        {anterior ? (
          <button onClick={() => irPara(anterior.numero)} className="group cursor-pointer text-left">
            <span className="block text-sm text-suave">← Dia {anterior.numero}</span>
            <span className="font-display text-lg font-bold text-texto group-hover:text-destaque">{anterior.titulo}</span>
          </button>
        ) : (
          <span />
        )}
        {proximo && (
          <button onClick={() => irPara(proximo.numero)} className="group cursor-pointer text-left sm:text-right">
            <span className="block text-sm text-suave">Dia {proximo.numero} →</span>
            <span className="font-display text-lg font-bold text-texto group-hover:text-destaque">{proximo.titulo}</span>
          </button>
        )}
      </nav>
    </div>
  )
}
