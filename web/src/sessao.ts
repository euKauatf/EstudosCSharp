import { useCallback, useEffect, useState } from 'react'
import { api, ErroApi } from './api.ts'
import type { Tema, Usuario } from './tipos.ts'

// Sessão do usuário logado. Quem guarda a sessão é a API (cookie); aqui só perguntamos "quem sou eu?".
// Se a API estiver num plano gratuito que "dorme", ela leva até ~1 minuto para acordar.
// Enquanto isso, tentamos de novo a cada 5 segundos (até 2 minutos).
const TENTATIVAS = 24

interface Estado {
  carregando: boolean
  acordando: boolean
  usuario: Usuario | null
}

export function useSessao() {
  const [estado, setEstado] = useState<Estado>({ carregando: true, acordando: false, usuario: null })

  useEffect(() => {
    let ativo = true
    const tentar = async (n: number) => {
      try {
        const usuario = await api.eu()
        if (ativo) setEstado({ carregando: false, acordando: false, usuario })
      } catch (e) {
        if (!ativo) return
        const servidorDormindo = !(e instanceof ErroApi) || e.status === 0 || e.status >= 500
        if (servidorDormindo && n < TENTATIVAS) {
          setEstado((s) => ({ ...s, acordando: true }))
          setTimeout(() => tentar(n + 1), 5000)
        } else {
          setEstado({ carregando: false, acordando: false, usuario: null })
        }
      }
    }
    tentar(1)
    return () => {
      ativo = false
    }
  }, [])

  // devolve null se deu certo, ou o motivo do erro
  const entrar = async (login: string, senha: string): Promise<string | null> => {
    try {
      const usuario = await api.entrar(login, senha)
      setEstado({ carregando: false, acordando: false, usuario })
      return null
    } catch (e) {
      if (e instanceof ErroApi && e.status === 401) return 'Login ou senha incorretos.'
      if (e instanceof ErroApi && e.status === 429) return 'Muitas tentativas. Espere um minuto e tente de novo.'
      return 'Não foi possível falar com o servidor. Confira se a API está rodando (dotnet run, na pasta api).'
    }
  }

  const sair = async () => {
    try {
      await api.sair()
    } finally {
      setEstado({ carregando: false, acordando: false, usuario: null })
    }
  }

  // Troca na tela na hora e salva na API; se falhar, volta ao tema anterior.
  const trocarTema = async (tema: Tema) => {
    const anterior = estado.usuario?.tema
    setEstado((s) => (s.usuario ? { ...s, usuario: { ...s.usuario, tema } } : s))
    try {
      await api.trocarTema(tema)
    } catch {
      if (anterior) setEstado((s) => (s.usuario ? { ...s, usuario: { ...s.usuario, tema: anterior } } : s))
    }
  }

  // chamado quando a API responde 401 no meio do uso (sessão expirou)
  const expirou = useCallback(() => setEstado({ carregando: false, acordando: false, usuario: null }), [])

  return { ...estado, entrar, sair, trocarTema, expirou }
}
