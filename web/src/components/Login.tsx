import { useState, type FormEvent } from 'react'
import Liquido from './Liquido.tsx'

const CAMPO =
  'w-full rounded-md border border-borda bg-superficie px-3 py-2.5 text-texto outline-none transition-colors focus:border-destaque'

export default function Login({ titulo, onEntrar }: { titulo: string; onEntrar: (login: string, senha: string) => Promise<string | null> }) {
  const [login, setLogin] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setEnviando(true)
    setErro(await onEntrar(login, senha))
    setEnviando(false)
  }

  return (
    <div className="fundo-decorado flex min-h-screen items-center justify-center px-4 py-10">
      <div className="entrada w-full max-w-sm space-y-8">
        <div className="flex items-center gap-4">
          <Liquido pct={45} tamanho={56} borda={8} />
          <div>
            <h1 className="font-display text-3xl leading-tight font-bold text-texto">{titulo}</h1>
            <p className="text-sm text-suave">Estudos C# · EF Core, Clean Architecture e Web API</p>
          </div>
        </div>

        <form onSubmit={enviar} className="space-y-4 rounded-2xl border border-borda bg-superficie p-7 shadow-sm">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-texto">Login</span>
            <input
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              autoFocus
              required
              className={CAMPO}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium text-texto">Senha</span>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="current-password"
              required
              className={CAMPO}
            />
          </label>

          {erro && (
            <p role="alert" className="text-sm text-rose-700 escuro:text-rose-300">
              {erro}
            </p>
          )}

          <button
            type="submit"
            disabled={enviando}
            className="w-full cursor-pointer rounded-md bg-destaque py-2.5 font-medium text-sobre-destaque transition-colors hover:bg-destaque-forte disabled:cursor-wait disabled:opacity-70"
          >
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  )
}
