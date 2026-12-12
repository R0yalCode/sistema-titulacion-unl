import type { BadgeVariant } from '@/components/ui/Badge'
import type { EstadoExpediente, PeticionDetalle } from '@/api/endpoints/expedientes'
import { presentarEstado } from '@/lib/estados'

/**
 * Matriz de acciones de V-05 (FE-T502/FE-T503), basada en las reglas
 * verificadas en el backend real (2026-11-12). Es solo una ayuda de interfaz:
 * el backend sigue autorizando o denegando cada operación.
 *
 * Discrepancia registrada: la matriz RBAC concede `peticiones:documento` POST
 * con ámbito ASIGNADO a varios funcionarios, pero `cargar_documento` solo
 * acepta al estudiante propietario o a la Secretaría de Carrera en peticiones
 * asignadas a la Secretaría. La interfaz aplica la regla más estricta.
 */

const ESTADOS_EXPEDIENTE_SOLICITUD: EstadoExpediente[] = ['BORRADOR', 'OBSERVADA']
const ESTADOS_PETICION_CARGA = ['PENDIENTE', 'SOLICITADO', 'CARGADO']
const DEPENDENCIA_SECRETARIA = 'SECRETARIA_CARRERA'

/**
 * `POST /peticiones/{id}/solicitar-emision/`: RBAC solo deja pasar al
 * ESTUDIANTE (propietario) y el servicio exige expediente BORRADOR/OBSERVADA y
 * petición PENDIENTE. La propiedad la garantiza el backend: un ESTUDIANTE solo
 * puede cargar el detalle de sus propios expedientes (SCOPE_OWN).
 */
export function puedeSolicitarEmision(
  roles: string[],
  estadoExpediente: EstadoExpediente,
  estadoPeticion: string,
): boolean {
  return (
    roles.includes('ESTUDIANTE') &&
    ESTADOS_EXPEDIENTE_SOLICITUD.includes(estadoExpediente) &&
    estadoPeticion === 'PENDIENTE'
  )
}

/**
 * Qué puede subir el rol para una petición:
 * - `cargar`: `POST /peticiones/{id}/documento/`, con el expediente en BORRADOR.
 *   El estudiante, cualquiera; la Secretaría, las que tramita.
 * - `corregir`: `POST /checklist/{id}/subsanar/`, si fue observada. El
 *   estudiante o la Secretaría de la carrera (DEC-02).
 *
 * Una petición observada nunca se carga por la primera vía: cambiaría el
 * documento sin devolver el expediente a verificación.
 */
export function accionDeCarga(
  roles: string[],
  estadoExpediente: EstadoExpediente,
  peticion: PeticionDetalle,
): 'cargar' | 'corregir' | null {
  const esEstudiante = roles.includes('ESTUDIANTE')
  const esSecretaria = roles.includes('SECRETARIA_CARRERA')
  if (estadoExpediente === 'OBSERVADA') {
    return peticion.observacion?.checklist_id && (esEstudiante || esSecretaria) ? 'corregir' : null
  }
  if (estadoExpediente !== 'BORRADOR' || !ESTADOS_PETICION_CARGA.includes(peticion.estado_peticion)) {
    return null
  }
  return esEstudiante || (esSecretaria && peticion.dependencia_emisora === DEPENDENCIA_SECRETARIA) ? 'cargar' : null
}

/** Etiqueta legible del estado real; delega en la fuente única `lib/estados`. */
export function presentarEstadoPeticion(estado: string): { label: string; variant: BadgeVariant } {
  return presentarEstado('peticion', estado)
}
