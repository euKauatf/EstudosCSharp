import { contarConcluidos, itensDoDia, proximoPasso, statusDe, idLicao } from '../status.ts'
import type { Progresso, Trilha, Usuario } from '../tipos.ts'
import { Assunto, SeloConcluido } from './Dia.tsx'
import Liquido from './Liquido.tsx'
import Secao from './Secao.tsx'

interface Navegacao {
  irPara: (numero: number | null, item?: string) => void
  irParaPagina: (pagina: string) => void
}

function Continuar({ trilha, progresso, irPara }: { trilha: Trilha; progresso: Progresso } & Pick<Navegacao, 'irPara'>) {
  const proximo = proximoPasso(trilha.dias, progresso)

  if (!proximo) {
    return (
      <div className="rounded-2xl border border-emerald-500/50 bg-emerald-500/10 p-6">
        <p className="font-display text-2xl font-bold text-texto">Você terminou os 14 dias.</p>
        <p className="mt-1 text-lg text-suave">Hora da homologação final da OficinaPro: peça a quem faz o papel de cliente para revisar.</p>
      </div>
    )
  }

  const { dia, tarefa } = proximo
  const id = tarefa ? tarefa.id : idLicao(dia)
  const emAndamento = statusDe(progresso, id) === 'Fazendo'
  return (
    <button
      onClick={() => irPara(dia.numero, tarefa ? `t-${tarefa.id}` : 'licao')}
      className="group flex w-full cursor-pointer flex-col gap-4 rounded-2xl border-2 border-destaque bg-superficie p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
    >
      <span>
        <span className="block text-sm font-medium text-destaque">
          {emAndamento ? 'Continuar de onde parou' : 'Próximo passo'}
        </span>
        <span className="mt-1 block font-display text-2xl font-bold text-texto">
          {tarefa ? tarefa.titulo : `Ler a lição: ${dia.titulo}`}
        </span>
        <span className="mt-0.5 block text-suave">
          Dia {dia.numero} · {tarefa ? 'tarefa do projeto OficinaPro' : dia.resumo}
        </span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-destaque px-5 py-2.5 font-medium text-sobre-destaque transition-colors group-hover:bg-destaque-forte sm:self-center">
        {emAndamento ? 'Continuar' : 'Começar'}
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
          <path d="M8.6 16.6 10 18l6-6-6-6-1.4 1.4 4.6 4.6z" />
        </svg>
      </span>
    </button>
  )
}

const COMO_USAR = [
  ['Leia a lição', 'Devagar, na ordem, digitando os exemplos. Basta saber programar o básico em qualquer linguagem. As caixas azuis "Para quem vem do frontend" comparam com JavaScript e React; são opcionais, e o botão Front no topo as esconde.'],
  ['Faça o teste rápido', 'Sem consultar. Se errar, volte ao trecho da lição antes de ir para o código.'],
  ['Construa a OficinaPro', 'Cada dia traz uma demanda do cliente. Você escreve todo o código; a dica aponta o caminho, nunca a resposta.'],
  ['Peça a homologação', 'Ao terminar as tarefas do dia, peça a alguém no papel de cliente (um colega, um mentor ou um assistente de IA) para revisar pelos critérios de aceite e "aceitar a entrega".'],
]

export default function Inicio({ usuario, trilha, progresso, irPara, irParaPagina }: { usuario: Usuario; trilha: Trilha; progresso: Progresso } & Navegacao) {
  const dias = trilha.dias
  const todos = dias.flatMap(itensDoDia)
  const feitos = contarConcluidos(todos, progresso)
  const primeiroNome = usuario.nome.split(' ')[0]

  return (
    <div className="entrada space-y-20 sm:space-y-24">
      <header className="space-y-10">
        <div className="flex flex-col-reverse gap-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl space-y-4">
            <p className="font-display text-xl font-medium text-destaque">Olá, {primeiroNome}!</p>
            <h1 className="font-display text-4xl leading-[1.05] font-bold tracking-tight text-texto sm:text-6xl">
              {trilha.titulo}
            </h1>
            <p className="text-lg leading-relaxed text-texto/85">{trilha.descricao}</p>
          </div>
          <div className="flex flex-col items-center gap-2 self-center">
            <Liquido pct={(feitos / todos.length) * 100} tamanho={168} texto={`${feitos}`} subtexto={`de ${todos.length}`} />
            <span className="text-sm text-suave">itens concluídos</span>
          </div>
        </div>
        <Continuar trilha={trilha} progresso={progresso} irPara={irPara} />
      </header>

      <Secao titulo="Como usar este guia" subtitulo="O mesmo ciclo todos os dias. Reserve umas 6 horas e siga o roteiro de cada dia.">
        <ol className="grid gap-4 sm:grid-cols-2">
          {COMO_USAR.map(([titulo, texto], i) => (
            <li key={titulo} className="rounded-xl border border-borda bg-superficie p-5 shadow-sm">
              <p className="flex items-baseline gap-2 font-display text-xl font-bold text-texto">
                <span className="font-mono text-sm text-destaque">{String(i + 1).padStart(2, '0')}</span>
                {titulo}
              </p>
              <p className="mt-1.5 leading-relaxed text-suave">{texto}</p>
            </li>
          ))}
        </ol>
      </Secao>

      <Secao titulo="Os 14 dias" subtitulo="C# e banco de dados primeiro, depois EF Core a fundo, Clean Architecture e, por fim, a Web API. Clique para abrir.">
        <div className="grid gap-5">
          {dias.map((d) => {
            const ids = itensDoDia(d)
            const feitosDia = contarConcluidos(ids, progresso)
            const completo = feitosDia === ids.length
            return (
              <button
                key={d.numero}
                onClick={() => irPara(d.numero)}
                className={`group relative flex cursor-pointer items-center gap-5 overflow-hidden rounded-2xl border bg-superficie p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-destaque hover:shadow-md sm:p-6 ${
                  completo ? 'border-emerald-500/60' : 'border-borda'
                }`}
              >
                <span className="pointer-events-none absolute -top-5 right-24 font-display text-[7rem] leading-none font-bold text-destaque/[0.06] transition-colors group-hover:text-destaque/[0.12]">
                  {d.numero}
                </span>
                <span className="relative min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 text-sm text-suave">
                    <span className="font-mono text-destaque">Dia {d.numero}</span>
                    <Assunto nome={d.assunto} />
                    {completo && <SeloConcluido />}
                  </span>
                  <span className="mt-0.5 block font-display text-2xl font-bold text-texto transition-colors group-hover:text-destaque">
                    {d.titulo}
                  </span>
                  <span className="mt-1 block text-suave">{d.resumo}</span>
                </span>
                <span className="relative flex shrink-0 flex-col items-center gap-1">
                  <Liquido pct={(feitosDia / ids.length) * 100} tamanho={56} borda={8} />
                  <span className="font-mono text-xs text-suave">
                    {feitosDia}/{ids.length}
                  </span>
                </span>
              </button>
            )
          })}
          <button
            onClick={() => irParaPagina('resumo')}
            className="group cursor-pointer rounded-2xl border-2 border-dashed border-borda p-5 text-left transition-colors hover:border-destaque sm:p-6"
          >
            <span className="block font-mono text-sm text-suave">Depois do dia 14</span>
            <span className="mt-0.5 block font-display text-2xl font-bold text-texto group-hover:text-destaque">
              Resumo da quinzena
            </span>
            <span className="mt-1 block text-suave">
              Tudo o que você marcou, dia por dia. Use para revisar o que ficou pendente antes da homologação final.
            </span>
          </button>
        </div>
      </Secao>
    </div>
  )
}
