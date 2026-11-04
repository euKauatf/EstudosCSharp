import type { ComponentType } from 'react'
import VisCamadas from './VisCamadas.tsx'
import VisChangeTracker from './VisChangeTracker.tsx'
import VisConcorrencia from './VisConcorrencia.tsx'
import VisConsulta from './VisConsulta.tsx'
import VisNmais1 from './VisNmais1.tsx'
import VisPipeline from './VisPipeline.tsx'
import VisSaveChanges from './VisSaveChanges.tsx'

// visualização interativa de cada dia (número do dia → componente)
export const visualizacoes: Partial<Record<number, ComponentType>> = {
  2: VisSaveChanges,
  5: VisConsulta,
  6: VisNmais1,
  7: VisChangeTracker,
  9: VisCamadas,
  11: VisPipeline,
  13: VisConcorrencia,
}
