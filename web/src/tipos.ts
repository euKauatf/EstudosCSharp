import type { ComponentType } from 'react'

// Os três estados de uma tarefa. Os nomes batem com o enum StatusTarefa da API.
export type Status = 'NaoComecei' | 'Fazendo' | 'Concluido'

// progresso = { "licao-1": "Concluido", "d1-solucao": "Fazendo", ... }
export type Progresso = Record<string, Status>

export type Tema = 'branco' | 'rosa' | 'preto'

export interface Usuario {
  login: string
  nome: string
  tema: Tema
}

export type Nivel = 'facil' | 'medio' | 'desafio'

// Uma tarefa do projeto OficinaPro. Regra: nada de solução pronta, só o que fazer, como conferir e uma dica.
export interface Tarefa {
  id: string
  titulo: string
  nivel: Nivel
  exercita: string[]
  resumo: string
  criterios: string[]
  dica: string
}

export interface Pergunta {
  pergunta: string
  opcoes: string[]
  correta: number
  explicacao: string
}

export interface AulaCurso {
  secao: number
  aulas: string
  sobre: string
}

export interface Link {
  titulo: string
  url: string
}

export interface Bloco {
  tempo: string
  atividade: string
}

export type Assunto = 'C#' | 'EF Core' | 'Clean Architecture' | 'Web API'

export interface Dia {
  numero: number
  titulo: string
  resumo: string
  assunto: Assunto
  intro: string[]
  estudar: string[]
  roteiro: Bloco[]
  licao: string
  aulas: AulaCurso[]
  leituras: Link[]
  quiz: Pergunta[]
  tarefas: Tarefa[]
}

export interface Termo {
  termo: string
  definicao: string
  frontend?: string
  dia: number
}

export interface Trilha {
  id: string
  titulo: string
  descricao: string
  dias: Dia[]
  glossario: Termo[]
  visualizacoes: Partial<Record<number, ComponentType>>
}
