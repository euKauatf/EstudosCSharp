import type { ReactNode } from 'react'

interface Props {
  titulo: string
  subtitulo?: string
  extra?: ReactNode
  id?: string
  children: ReactNode
}

export default function Secao({ titulo, subtitulo, children, extra, id }: Props) {
  return (
    <section id={id} className="scroll-mt-24 space-y-7">
      <div className="space-y-2 border-b border-borda pb-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="flex items-center gap-3 font-display text-3xl font-bold tracking-tight text-texto sm:text-4xl">
            <span className="h-8 w-1.5 shrink-0 rounded-full bg-destaque" aria-hidden />
            {titulo}
          </h2>
          {extra}
        </div>
        {subtitulo && <p className="pl-[1.125rem] text-lg leading-relaxed text-suave">{subtitulo}</p>}
      </div>
      {children}
    </section>
  )
}
