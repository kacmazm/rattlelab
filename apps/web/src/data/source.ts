import bfsSource from '../../../../engines/rust/src/bfs.rs?raw'
import gridSource from '../../../../engines/rust/src/grid.rs?raw'
import runtimeValidationSource from '../../../../engines/rust/src/runtime_validation.rs?raw'
import validationSource from '../../../../engines/rust/src/validation.rs?raw'
import type { SourceFile } from '../types'

export const rustFiles: SourceFile[] = [
  {
    id: 'bfs',
    path: 'engines/rust/src/bfs.rs',
    label: 'bfs.rs',
    content: bfsSource,
  },
  {
    id: 'grid',
    path: 'engines/rust/src/grid.rs',
    label: 'grid.rs',
    content: gridSource,
  },
  {
    id: 'runtime-validation',
    path: 'engines/rust/src/runtime_validation.rs',
    label: 'runtime_validation.rs',
    content: runtimeValidationSource,
  },
  {
    id: 'input-validation',
    path: 'engines/rust/src/validation.rs',
    label: 'validation.rs',
    content: validationSource,
  },
]
