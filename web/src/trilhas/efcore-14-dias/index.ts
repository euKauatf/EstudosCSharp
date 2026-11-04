import type { Trilha } from '../../tipos.ts'
import { dias, termos } from './dias/index.ts'
import { visualizacoes } from './visualizacoes/index.ts'

const trilha: Trilha = {
  // id usado na API para separar o progresso de cada trilha (só letras minúsculas, números e hífen)
  id: 'efcore-14-dias',
  titulo: 'EF Core em 14 dias',
  descricao:
    'Duas semanas para ir do zero no .NET a uma API completa: C#, banco de dados, EF Core a fundo, Clean Architecture e ASP.NET Core Web API, construindo a OficinaPro um pouco por dia.',
  dias,
  glossario: termos,
  visualizacoes,
}

export default trilha
