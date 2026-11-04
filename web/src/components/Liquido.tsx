import { useId } from 'react'

// Uma onda com dois períodos (400 de largura). Deslizando 200 para a esquerda, o movimento fica contínuo.
const ONDA = 'M0,0 Q50,-8 100,0 T200,0 T300,0 T400,0 V260 H0 Z'

interface Props {
  pct: number
  tamanho?: number
  texto?: string
  subtexto?: string
  borda?: number
  fonte?: number
}

// Círculo que enche de líquido conforme o progresso (pct de 0 a 100).
export default function Liquido({ pct, tamanho = 160, texto, subtexto, borda = 4, fonte = 52 }: Props) {
  const id = `liq${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  // 0% fica abaixo do círculo; 100% passa do topo, para não sobrar fresta
  const y = pct <= 0 ? 212 : pct >= 100 ? -14 : 196 - (pct / 100) * 192

  return (
    <svg
      viewBox="0 0 200 200"
      width={tamanho}
      height={tamanho}
      role="img"
      aria-label={`${Math.round(pct)}% concluído`}
      className="shrink-0"
    >
      <defs>
        <clipPath id={id}>
          <circle cx="100" cy="100" r="96" />
        </clipPath>
      </defs>
      <circle cx="100" cy="100" r="96" fill="var(--destaque-claro)" />
      <g clipPath={`url(#${id})`}>
        <g className="liquido-nivel" style={{ transform: `translateY(${y}px)` }}>
          <path d={ONDA} className="onda onda-lenta" fill="var(--destaque)" opacity="0.4" />
          <path d={ONDA} className="onda" fill="var(--destaque)" transform="translate(0 6)" />
        </g>
      </g>
      <circle cx="100" cy="100" r={96 - borda / 2} fill="none" stroke="var(--destaque)" strokeWidth={borda} />
      {texto && (
        <text
          x="100"
          y={subtexto ? 104 : 100 + fonte * 0.35}
          textAnchor="middle"
          className="font-display"
          fontSize={fonte}
          fontWeight="700"
          fill="var(--texto)"
          stroke="var(--superficie)"
          strokeWidth={fonte / 7}
          paintOrder="stroke"
        >
          {texto}
        </text>
      )}
      {subtexto && (
        <text
          x="100"
          y="136"
          textAnchor="middle"
          className="font-mono"
          fontSize="17"
          fill="var(--texto)"
          stroke="var(--superficie)"
          strokeWidth="5"
          paintOrder="stroke"
        >
          {subtexto}
        </text>
      )}
    </svg>
  )
}
