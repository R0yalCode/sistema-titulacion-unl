import { useContext, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ExpedienteDetalle, PeticionDetalle } from '@/api/endpoints/expedientes'
import { ToastContext } from '@/components/feedback/ToastProvider'
import { describeAccionError, useSubsanarChecklist } from '@/features/expediente'
import { esperarConfirmacion, useProgresoSubida } from '@/lib/subidas'
import { accionDeCarga } from './accionesPeticion'
import { CargarDocumentoDialog } from './CargarDocumentoDialog'
import { PeticionesTabla } from './PeticionesTabla'
import { useCargarDocumento, useSolicitarEmision } from './queries'
import { SolicitarEmisionDialog } from './SolicitarEmisionDialog'

type GestionPeticionesProps = { expediente: ExpedienteDetalle; roles: string[] }

/**
 * Documentos del expediente con las acciones del rol: solicitar, cargar y
 * corregir. La usan el estudiante (V-05) y la Secretaría (detalle de V-08).
 *
 * `?atender=<petición>` (avisos) abre directamente el formulario, si todavía
 * hay algo que cargar o corregir.
 */
export function GestionPeticiones({ expediente, roles }: GestionPeticionesProps) {
  const toast = useContext(ToastContext)
  const [params] = useSearchParams()
  const [aSolicitar, setASolicitar] = useState<PeticionDetalle | null>(null)
  const [aCargar, setACargar] = useState<PeticionDetalle | null>(() => {
    const pedida = expediente.peticiones.find(({ id }) => id === params.get('atender'))
    return pedida && accionDeCarga(roles, expediente.estado, pedida) ? pedida : null
  })
  const [error, setError] = useState<string | null>(null)
  const [completada, setCompletada] = useState(false)
  const solicitar = useSolicitarEmision(expediente.id)
  const cargar = useCargarDocumento(expediente.id)
  const corregir = useSubsanarChecklist(expediente.id)
  const progreso = useProgresoSubida()
  const subiendo = cargar.isPending || corregir.isPending

  function abrirCarga(peticion: PeticionDetalle) {
    setError(null)
    setCompletada(false)
    progreso.reiniciar()
    setACargar(peticion)
  }

  async function confirmarSolicitud(peticion: PeticionDetalle) {
    setError(null)
    try {
      await solicitar.mutateAsync(peticion.id)
      setASolicitar(null)
      toast?.showToast(`Emisión solicitada: ${peticion.requisito_nombre}.`, 'success')
    } catch (causa) {
      setError(describeAccionError(causa))
    }
  }

  async function confirmarCarga(peticion: PeticionDetalle, archivo: File) {
    // Evita un segundo envío si ya hay uno en curso (doble clic o «Reintentar»).
    if (subiendo) {
      return
    }
    setError(null)
    progreso.reiniciar()
    try {
      const checklistId = peticion.observacion?.checklist_id
      const documento = checklistId
        ? await corregir.mutateAsync({ id: checklistId, archivo, onProgress: progreso.onProgress })
        : await cargar.mutateAsync({ peticionId: peticion.id, archivo, onProgress: progreso.onProgress })
      // Confirmación visible solo después del 201 real del servidor.
      setCompletada(true)
      await esperarConfirmacion()
      setACargar(null)
      toast?.showToast(
        checklistId
          ? `Corrección enviada (versión ${documento.version}). El documento volverá a revisarse.`
          : `Documento cargado (versión ${documento.version}).`,
        'success',
      )
    } catch (causa) {
      setError(describeAccionError(causa))
    }
  }

  return (
    <>
      <PeticionesTabla
        estadoExpediente={expediente.estado}
        expedienteId={expediente.id}
        numeroExpediente={expediente.numero_expediente}
        peticiones={expediente.peticiones}
        roles={roles}
        onCargar={abrirCarga}
        onSolicitar={(peticion) => {
          setError(null)
          setASolicitar(peticion)
        }}
      />
      <SolicitarEmisionDialog
        error={error}
        peticion={aSolicitar}
        submitting={solicitar.isPending}
        onClose={() => setASolicitar(null)}
        onConfirm={(peticion) => void confirmarSolicitud(peticion as PeticionDetalle)}
      />
      <CargarDocumentoDialog
        completed={completada}
        error={error}
        key={aCargar?.id ?? 'cerrado'}
        peticion={aCargar}
        submitting={subiendo}
        uploadPercent={progreso.percent}
        onClose={() => setACargar(null)}
        onConfirm={(peticion, archivo) => void confirmarCarga(peticion, archivo)}
      />
    </>
  )
}
