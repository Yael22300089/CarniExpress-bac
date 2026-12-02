import type { Rol } from '../types'

export function rutaInicio(rol: Rol): string {
  switch (rol) {
    case 'CLIENTE':
      return '/catalogo'
    case 'EMPLEADO':
    case 'ADMIN':
      return '/panel'
    case 'REPARTIDOR':
      return '/entregas'
    default:
      return '/perfil'
  }
}

export function etiquetaRol(rol: Rol): string {
  switch (rol) {
    case 'CLIENTE':
      return 'Cliente'
    case 'EMPLEADO':
      return 'Empleado'
    case 'REPARTIDOR':
      return 'Repartidor'
    case 'ADMIN':
      return 'Administrador'
  }
}
