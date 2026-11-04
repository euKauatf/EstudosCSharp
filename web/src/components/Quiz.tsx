import { useState } from 'react'
import type { Pergunta } from '../tipos.ts'

// Teste rápido do dia. As respostas ficam só na tela (não vão para a API): é para fixar, não para dar nota.
export default function Quiz({ perguntas }: { perguntas: Pergunta[] }) {
  const [respostas, setRespostas] = useState<Record<number, number>>({})
  const respondidas = Object.keys(respostas).length
  const acertos = perguntas.filter((p, i) => respostas[i] === p.correta).length

  return (
    <div className="space-y-6">
      {perguntas.map((p, i) => {
        const escolhida = respostas[i]
        const respondeu = escolhida !== undefined
        return (
          <fieldset key={p.pergunta} className="rounded-2xl border border-borda bg-superficie p-5 shadow-sm sm:p-6">
            <legend className="sr-only">Pergunta {i + 1}</legend>
            <p className="flex gap-3 text-lg leading-snug font-medium text-texto">
              <span className="font-mono text-base text-destaque">{String(i + 1).padStart(2, '0')}</span>
              <span>{p.pergunta}</span>
            </p>
            <div className="mt-4 grid gap-2">
              {p.opcoes.map((o, j) => {
                const certa = j === p.correta
                const marcada = j === escolhida
                let cor = 'border-borda hover:border-destaque/60'
                if (respondeu && certa) cor = 'border-emerald-500 bg-emerald-500/10'
                else if (respondeu && marcada) cor = 'border-rose-500 bg-rose-500/10'
                else if (respondeu) cor = 'border-borda opacity-70'
                return (
                  <button
                    key={o}
                    disabled={respondeu}
                    onClick={() => setRespostas((r) => ({ ...r, [i]: j }))}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-2.5 text-left leading-snug text-texto transition-colors disabled:cursor-default ${cor}`}
                  >
                    <span className="mt-0.5 font-mono text-sm text-suave">{String.fromCharCode(97 + j)})</span>
                    <span>{o}</span>
                  </button>
                )
              })}
            </div>
            {respondeu && (
              <p
                className={`entrada mt-4 rounded-xl border-l-4 px-4 py-3 leading-relaxed text-texto ${
                  escolhida === p.correta ? 'border-emerald-500 bg-emerald-500/10' : 'border-rose-500 bg-rose-500/10'
                }`}
              >
                <strong className="font-semibold">{escolhida === p.correta ? 'Isso! ' : 'Não é essa. '}</strong>
                {p.explicacao}
              </p>
            )}
          </fieldset>
        )
      })}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-destaque-claro px-5 py-3">
        <span className="text-texto">
          {respondidas === perguntas.length
            ? `Você acertou ${acertos} de ${perguntas.length}. ${acertos === perguntas.length ? 'Pode seguir!' : 'Releia as partes da lição ligadas às que errou.'}`
            : `${respondidas} de ${perguntas.length} respondidas`}
        </span>
        {respondidas > 0 && (
          <button onClick={() => setRespostas({})} className="cursor-pointer text-sm font-medium text-destaque hover:underline">
            Refazer o teste
          </button>
        )}
      </div>
    </div>
  )
}
