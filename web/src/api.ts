// Cliente da API (pasta ../api). A sessão vai num cookie, então não há token para guardar aqui.
import type { Status, Tema, Usuario } from './tipos.ts'

export class ErroApi extends Error {
  status: number
  constructor(status: number) {
    super(`Erro ${status} na API`)
    this.status = status
  }
}

async function chamar<T>(metodo: string, url: string, corpo?: unknown): Promise<T> {
  let resposta: Response
  try {
    resposta = await fetch(url, {
      method: metodo,
      headers: corpo ? { 'Content-Type': 'application/json' } : undefined,
      body: corpo ? JSON.stringify(corpo) : undefined,
      credentials: 'same-origin',
    })
  } catch {
    throw new ErroApi(0) // sem conexão com o servidor
  }

  if (!resposta.ok) throw new ErroApi(resposta.status)
  return (resposta.status === 204 ? null : await resposta.json()) as T
}

export interface ItemProgresso {
  itemId: string
  status: Status
  atualizadoEm: string
}

export const api = {
  eu: () => chamar<Usuario>('GET', '/api/auth/eu'),
  entrar: (login: string, senha: string) => chamar<Usuario>('POST', '/api/auth/login', { login, senha }),
  sair: () => chamar<null>('POST', '/api/auth/logout'),
  trocarTema: (tema: Tema) => chamar<Usuario>('PUT', '/api/auth/tema', { tema }),

  progresso: (trilha: string) => chamar<ItemProgresso[]>('GET', `/api/progresso/${trilha}`),
  alterarStatus: (trilha: string, itemId: string, status: Status) =>
    chamar<null>('PUT', `/api/progresso/${trilha}/${itemId}`, { status }),
}
