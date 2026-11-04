import { ORDEM_STATUS, STATUS } from '../status.ts'
import type { Nivel, Status, Tarefa as TipoTarefa } from '../tipos.ts'

const NIVEIS: Record<Nivel, { rotulo: string; ponto: string }> = {
  facil: { rotulo: 'fácil', ponto: 'bg-emerald-500' },
  medio: { rotulo: 'médio', ponto: 'bg-amber-500' },
  desafio: { rotulo: 'desafio', ponto: 'bg-rose-500' },
}

const CORES_STATUS: Record<Status, string> = {
  NaoComecei: 'border-borda hover:border-destaque/50',
  Fazendo: 'border-amber-400',
  Concluido: 'border-destaque',
}

export function SeletorStatus({ status, onAlterar }: { status: Status; onAlterar: (s: Status) => void }) {
  return (
    <div role="radiogroup" aria-label="Status" className="inline-flex flex-wrap rounded-lg border border-borda bg-fundo p-1">
      {ORDEM_STATUS.map((s) => {
        const ativo = s === status
        return (
          <button
            key={s}
            role="radio"
            aria-checked={ativo}
            onClick={() => onAlterar(s)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${
              ativo ? 'bg-superficie font-medium text-texto shadow-sm' : 'text-suave hover:text-texto'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${STATUS[s].ponto}`} />
            {STATUS[s].rotulo}
          </button>
        )
      })}
    </div>
  )
}

interface Props {
  tarefa: TipoTarefa
  ordem: number
  status: Status
  onAlterar: (s: Status) => void
}

export default function Tarefa({ tarefa, ordem, status, onAlterar }: Props) {
  const nivel = NIVEIS[tarefa.nivel]
  const feita = status === 'Concluido'

  return (
    <article
      id={`t-${tarefa.id}`}
      className={`scroll-mt-28 rounded-2xl border bg-superficie p-5 shadow-sm transition-colors sm:p-6 ${CORES_STATUS[status]}`}
    >
      <div className="flex items-start gap-4">
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-sm transition-colors ${
            feita ? 'border-destaque bg-destaque text-sobre-destaque' : 'border-borda text-suave'
          }`}
        >
          {feita ? (
            <svg viewBox="0 0 20 20" className="h-4 w-4 fill-current">
              <path d="M7.6 13.2 4.4 10l-1.2 1.2 4.4 4.4 9.2-9.2-1.2-1.2z" />
            </svg>
          ) : (
            ordem
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-2xl leading-tight font-bold text-texto">{tarefa.titulo}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-suave">
            <span className="inline-flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${nivel.ponto}`} />
              {nivel.rotulo}
            </span>
            <span className="font-mono text-xs">{tarefa.exercita.join(' · ')}</span>
          </p>
          <p className="mt-3 leading-relaxed text-texto/90">{tarefa.resumo}</p>

          <div className="mt-4 rounded-xl bg-fundo px-4 py-3">
            <p className="text-sm font-semibold text-texto">Como o cliente vai conferir</p>
            <ul className="mt-2 space-y-1.5">
              {tarefa.criterios.map((c) => (
                <li key={c} className="flex gap-2 text-[0.95rem] leading-snug text-texto/90">
                  <span className="mt-[0.2rem] h-3.5 w-3.5 shrink-0 rounded border border-destaque/60" aria-hidden />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          <details className="group mt-4">
            <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-amber-700 select-none hover:underline escuro:text-amber-300">
              <span className="inline-block text-xs transition group-open:rotate-90">▸</span> Travou? Ver uma dica
            </summary>
            <p className="mt-2 border-l-2 border-amber-400 pl-4 leading-relaxed text-texto/90">{tarefa.dica}</p>
          </details>

          <div className="mt-5">
            <SeletorStatus status={status} onAlterar={onAlterar} />
          </div>
        </div>
      </div>
    </article>
  )
}
