import type { Centimos } from './dinero.ts'

export interface Academia {
  id: string
  nombre: string
  deuda: Centimos
  activa: boolean
  version: number
}

export function deudaTotal(academias: readonly Academia[]): Centimos {
  return academias
    .filter((academia) => academia.activa)
    .reduce((suma, academia) => suma + academia.deuda, 0)
}
