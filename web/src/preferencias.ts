import { useSyncExternalStore } from 'react'

// Preferências que valem só neste navegador (não vão para a API).
// Por enquanto, uma: mostrar ou não as caixas "Para quem vem do frontend" (ligadas por padrão).
const CHAVE_FRONTEND = 'estudos-csharp:comparacoes-frontend'
const ouvintes = new Set<() => void>()

function lerFrontend() {
  try {
    return localStorage.getItem(CHAVE_FRONTEND) !== '0'
  } catch {
    return true
  }
}

let mostrarFrontend = lerFrontend()

export function alternarComparacoesFrontend() {
  mostrarFrontend = !mostrarFrontend
  try {
    localStorage.setItem(CHAVE_FRONTEND, mostrarFrontend ? '1' : '0')
  } catch {
    // sem armazenamento: vale só até recarregar a página
  }
  ouvintes.forEach((avisar) => avisar())
}

export function useComparacoesFrontend() {
  return useSyncExternalStore(
    (avisar) => {
      ouvintes.add(avisar)
      return () => ouvintes.delete(avisar)
    },
    () => mostrarFrontend,
  )
}
