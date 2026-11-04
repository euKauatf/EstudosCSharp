import { useEffect, useState } from 'react'
import { api, ErroApi } from './api.ts'
import type { Progresso, Status } from './tipos.ts'

// Progresso do usuário logado em uma trilha, salvo na API.
export function useProgresso(trilha: string, aoExpirar: () => void) {
  const [progresso, setProgresso] = useState<Progresso>({})
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    let ativo = true
    api
      .progresso(trilha)
      .then((lista) => {
        if (ativo) setProgresso(Object.fromEntries(lista.map((p) => [p.itemId, p.status])))
      })
      .catch((e) => {
        if (!ativo) return
        if (e instanceof ErroApi && e.status === 401) aoExpirar()
        else setErro('Não foi possível carregar seu progresso.')
      })
    return () => {
      ativo = false
    }
  }, [trilha, aoExpirar])

  // Atualiza na tela na hora e desfaz se a API recusar.
  const alterar = async (itemId: string, status: Status) => {
    const anterior = progresso[itemId]
    setProgresso((p) => ({ ...p, [itemId]: status }))
    setErro(null)
    try {
      await api.alterarStatus(trilha, itemId, status)
    } catch (e) {
      setProgresso((p) => {
        const copia = { ...p }
        if (anterior) copia[itemId] = anterior
        else delete copia[itemId]
        return copia
      })
      if (e instanceof ErroApi && e.status === 401) aoExpirar()
      else setErro('Não foi possível salvar. Verifique se a API está rodando e tente de novo.')
    }
  }

  return { progresso, erro, alterar }
}
