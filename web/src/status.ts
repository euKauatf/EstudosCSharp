import type { Dia, Progresso, Status, Tarefa } from './tipos.ts'

export const STATUS: Record<Status, { rotulo: string; ponto: string }> = {
  NaoComecei: { rotulo: 'Não comecei', ponto: 'bg-borda' },
  Fazendo: { rotulo: 'Fazendo', ponto: 'bg-amber-500' },
  Concluido: { rotulo: 'Concluído', ponto: 'bg-destaque' },
}

export const ORDEM_STATUS: Status[] = ['NaoComecei', 'Fazendo', 'Concluido']

export const statusDe = (progresso: Progresso, id: string): Status => progresso[id] ?? 'NaoComecei'

// A lição de cada dia também conta como um item: "li a lição inteira".
export const idLicao = (dia: Dia) => `licao-${dia.numero}`

export const itensDoDia = (dia: Dia) => [idLicao(dia), ...dia.tarefas.map((t) => t.id)]

export const contarConcluidos = (ids: string[], progresso: Progresso) =>
  ids.filter((id) => statusDe(progresso, id) === 'Concluido').length

export function pctDia(dia: Dia, progresso: Progresso) {
  const ids = itensDoDia(dia)
  return (contarConcluidos(ids, progresso) / ids.length) * 100
}

export interface Proximo {
  dia: Dia
  tarefa: Tarefa | null // null = o próximo passo é ler a lição
}

// O que fazer agora: primeiro algo em andamento; senão, o primeiro item não começado (lição antes das tarefas).
export function proximoPasso(dias: Dia[], progresso: Progresso): Proximo | null {
  const todos = dias.flatMap((d) => [
    { dia: d, tarefa: null, id: idLicao(d) },
    ...d.tarefas.map((t) => ({ dia: d, tarefa: t, id: t.id })),
  ])
  const achado =
    todos.find((x) => statusDe(progresso, x.id) === 'Fazendo') ??
    todos.find((x) => statusDe(progresso, x.id) === 'NaoComecei')
  return achado ? { dia: achado.dia, tarefa: achado.tarefa } : null
}
