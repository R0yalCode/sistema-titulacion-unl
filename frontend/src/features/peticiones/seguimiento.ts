/**
 * V-06 (FE-T601): no existe `GET /api/v1/peticiones/{id}/` (BE-02, verificado
 * 2026-11-12: `PeticionDocumentalViewSet` existe en `views.py` pero no está
 * registrado en `config/urls.py`). La petición se resuelve desde las
 * peticiones anidadas en `GET /api/v1/expedientes/{id}/`.
 */
export function buscarPeticion<T extends { id: string }>(
  peticiones: T[],
  peticionId: string | undefined,
): T | undefined {
  if (!peticionId) {
    return undefined
  }
  return peticiones.find((peticion) => peticion.id === peticionId)
}

const DESCRIPCION_ESTADO: Record<string, string> = {
  PENDIENTE: 'La emisión del documento todavía no se ha solicitado al responsable de trámite.',
  SOLICITADO: 'Se solicitó la emisión del documento al responsable de trámite; todavía no hay un documento cargado.',
  CARGADO: 'Hay un documento cargado para este requisito.',
  LEGALIZADO: 'El documento de este requisito consta como legalizado.',
  VERIFICADO: 'El documento de este requisito consta como verificado.',
  OBSERVADO:
    'El documento fue observado y espera una corrección.',
}

/**
 * Explica solo el estado actual real. No se infieren estados anteriores ni
 * hitos futuros: el backend no expone el historial de la petición (BE-02) y,
 * por ejemplo, una petición puede pasar a CARGADO sin haber estado SOLICITADO.
 */
export function describirEstadoPeticion(estado: string): string {
  return DESCRIPCION_ESTADO[estado] ?? `Estado informado por el sistema: ${estado}.`
}
