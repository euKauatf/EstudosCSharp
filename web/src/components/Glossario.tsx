import { useState } from 'react'
import { useComparacoesFrontend } from '../preferencias.ts'
import type { Trilha } from '../tipos.ts'

const semAcento = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

// Glossário da quinzena: cada termo novo, em português claro. Alguns trazem uma comparação opcional
// para quem vem do frontend, que some quando o leitor desliga as comparações.
export default function Glossario({ trilha, irPara }: { trilha: Trilha; irPara: (n: number) => void }) {
  const [busca, setBusca] = useState('')
  const mostrarFrontend = useComparacoesFrontend()
  const termos = [...trilha.glossario]
    .sort((a, b) => a.termo.localeCompare(b.termo, 'pt-BR'))
    .filter((t) => {
      const q = semAcento(busca.trim())
      const frontend = mostrarFrontend ? (t.frontend ?? '') : ''
      return !q || semAcento(`${t.termo} ${t.definicao} ${frontend}`).includes(q)
    })

  return (
    <div className="entrada space-y-12">
      <header className="space-y-4">
        <p className="font-display text-xl font-medium text-destaque">Consulta</p>
        <h1 className="font-display text-4xl leading-[1.05] font-bold tracking-tight text-texto sm:text-6xl">Glossário</h1>
        <p className="text-lg leading-relaxed text-texto/85">
          Os termos que aparecem durante os 14 dias. Quando bater a dúvida "o que era isso mesmo?", procure aqui.
        </p>
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Procurar um termo (ex.: DbContext, middleware, DTO)"
          aria-label="Procurar no glossário"
          className="w-full rounded-lg border border-borda bg-superficie px-4 py-3 text-texto outline-none transition-colors focus:border-destaque"
        />
      </header>

      <dl className="grid gap-4">
        {termos.map((t) => (
          <div key={t.termo} className="rounded-2xl border border-borda bg-superficie p-5 shadow-sm">
            <dt className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-display text-xl font-bold text-texto">{t.termo}</span>
              <button onClick={() => irPara(t.dia)} className="cursor-pointer font-mono text-xs text-destaque hover:underline">
                visto no dia {t.dia}
              </button>
            </dt>
            <dd className="mt-2 space-y-2 leading-relaxed text-texto/90">
              <p>{t.definicao}</p>
              {mostrarFrontend && t.frontend && (
                <p className="rounded-lg bg-sky-500/10 px-3 py-2 text-[0.95rem] text-texto/90">
                  <span className="font-semibold text-sky-700 escuro:text-sky-300">No frontend: </span>
                  {t.frontend}
                </p>
              )}
            </dd>
          </div>
        ))}
        {termos.length === 0 && <p className="text-suave">Nenhum termo encontrado.</p>}
      </dl>
    </div>
  )
}
