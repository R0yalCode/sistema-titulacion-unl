import { useState } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ChecklistItem } from '@/api/endpoints/checklist'
import type { ApiRequestError } from '@/api/errors'
import type { EstadoExpediente, PeticionDetalle } from '@/api/endpoints/expedientes'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { ErrorState } from '@/components/ui/ErrorState'
import { FileUpload } from '@/components/ui/FileUpload'
import { ForbiddenState } from '@/components/ui/ForbiddenState'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Textarea } from '@/components/ui/Textarea'
import { presentApiError } from '@/lib/apiErrorPresentation'
import { puedeEnviarseDocumento } from '@/lib/revisionDocumento'
import { estadoSubida, useProgresoSubida } from '@/lib/subidas'
import { AccionesDocumento, rutaDocumento } from './AccionesDocumento'
import { puedeDescargar, puedeEvaluarItem, puedeSubsanarItem, puedeVerChecklist } from './accionesPorRolEstado'
import { describeAccionError } from './errors'
import { useEvaluarChecklist, useSubsanarChecklist } from './queries'
import styles from './ChecklistSection.module.css'

type ChecklistSectionProps = {
  query: UseQueryResult<ChecklistItem[], ApiRequestError>
  roles: string[]
  estadoExpediente: EstadoExpediente
  esPropietario: boolean
  expedienteId: string
  /** Para abrir desde cada requisito el documento que se evalúa. */
  peticiones: PeticionDetalle[]
}

export function ChecklistSection({
  query,
  roles,
  estadoExpediente,
  esPropietario,
  expedienteId,
  peticiones,
}: ChecklistSectionProps) {
  if (!puedeVerChecklist(roles)) {
    return (
      <ForbiddenState
        description="El checklist de verificación no está disponible para su rol."
        title="No disponible para su rol"
      />
    )
  }

  if (query.isError) {
    const presentation = presentApiError(query.error)
    if (presentation.kind === 'forbidden') {
      return <ForbiddenState description={presentation.description} title={presentation.title} />
    }
    return (
      <ErrorState
        description={presentation.description}
        title={presentation.title}
        onRetry={() => query.refetch()}
      />
    )
  }

  if (query.isLoading) {
    return <Skeleton count={3} label="Cargando checklist…" />
  }

  const items = query.data ?? []
  if (items.length === 0) {
    return <p className={styles.empty}>Este expediente no tiene checklist registrado todavía.</p>
  }

  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <ChecklistRow
          esPropietario={esPropietario}
          estadoExpediente={estadoExpediente}
          expedienteId={expedienteId}
          item={item}
          key={item.id}
          peticion={peticiones.find((peticion) => peticion.requisito_codigo === item.requisito_codigo)}
          roles={roles}
        />
      ))}
    </ul>
  )
}

type ChecklistRowProps = {
  item: ChecklistItem
  roles: string[]
  estadoExpediente: EstadoExpediente
  esPropietario: boolean
  expedienteId: string
  peticion?: PeticionDetalle
}

function ChecklistRow({ item, roles, estadoExpediente, esPropietario, expedienteId, peticion }: ChecklistRowProps) {
  const [observando, setObservando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const evaluarMutation = useEvaluarChecklist(expedienteId)
  const subsanarMutation = useSubsanarChecklist(expedienteId)
  const progresoSubsanacion = useProgresoSubida()
  const [archivoSubsanacion, setArchivoSubsanacion] = useState<File | null>(null)
  // Archivo elegido y archivo revisado/confirmado (mismo objeto File).
  const [archivoElegido, setArchivoElegido] = useState<File | null>(null)
  const [archivoConfirmado, setArchivoConfirmado] = useState<File | null>(null)
  const { confirm, dialog } = useConfirm()

  const puedeEvaluar = puedeEvaluarItem(roles, estadoExpediente, item.estado_verificacion)
  const puedeSubsanar = puedeSubsanarItem(roles, estadoExpediente, item.estado_verificacion, esPropietario)

  async function handleVerificar() {
    const confirmado = await confirm({
      title: '¿Marcar como verificado?',
      description: `El requisito "${item.requisito_nombre}" quedará como VERIFICADO.`,
      confirmLabel: 'Marcar como verificado',
    })
    if (!confirmado) {
      return
    }
    setError(null)
    try {
      await evaluarMutation.mutateAsync({ id: item.id, payload: { estado_verificacion: 'VERIFICADO' } })
    } catch (mutationError) {
      setError(describeAccionError(mutationError))
    }
  }

  async function handleObservar() {
    if (!motivo.trim()) {
      setError('Ingrese el motivo de la observación.')
      return
    }
    setError(null)
    try {
      await evaluarMutation.mutateAsync({
        id: item.id,
        payload: { estado_verificacion: 'OBSERVADO', motivo_observacion: motivo.trim() },
      })
      setObservando(false)
      setMotivo('')
    } catch (mutationError) {
      setError(describeAccionError(mutationError))
    }
  }

  // La subsanación se envía con "Enviar subsanación", solo tras revisar y
  // confirmar el archivo; su error se muestra en la tarjeta del archivo, con
  // "Reintentar" (mismo archivo) y "Quitar archivo".
  async function handleSubsanar(archivo: File | null) {
    if (subsanarMutation.isPending || !puedeEnviarseDocumento(archivo, archivoConfirmado)) {
      return
    }
    setError(null)
    setArchivoSubsanacion(archivo)
    progresoSubsanacion.reiniciar()
    try {
      await subsanarMutation.mutateAsync({ id: item.id, archivo, onProgress: progresoSubsanacion.onProgress })
    } catch {
      // El mensaje real se lee de subsanarMutation.error.
    }
  }

  function elegirArchivo(archivo: File | null) {
    setArchivoElegido(archivo)
    // Un resultado anterior no se aplica a un archivo nuevo.
    setArchivoSubsanacion(null)
    subsanarMutation.reset()
  }

  function descartarSubsanacion() {
    elegirArchivo(null)
  }

  const puedeEnviarSubsanacion =
    puedeEnviarseDocumento(archivoElegido, archivoConfirmado) &&
    !subsanarMutation.isPending &&
    !subsanarMutation.isSuccess

  return (
    <li className={`${styles.item} ${item.estado_verificacion === 'OBSERVADO' ? styles.observado : ''}`}>
      {dialog}
      <div className={styles.itemHeader}>
        <strong className={styles.nombre}>{item.requisito_nombre}</strong>
        <StatusBadge dominio="checklist" valor={item.estado_verificacion} />
      </div>

      {peticion?.documento && puedeDescargar(roles, peticion.dependencia_emisora) && (
        <AccionesDocumento
          nombre={`${item.requisito_codigo}.pdf`}
          ruta={rutaDocumento(peticion.id)}
          titulo={item.requisito_nombre}
        />
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      {puedeEvaluar && !observando && (
        <div className={styles.actions}>
          <Button loading={evaluarMutation.isPending} size="sm" onClick={() => void handleVerificar()}>
            Verificar
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setObservando(true)}>
            Observar
          </Button>
        </div>
      )}

      {puedeEvaluar && observando && (
        <div className={styles.observarForm}>
          <Textarea
            label="Motivo de la observación"
            required
            value={motivo}
            onChange={(event) => setMotivo(event.target.value)}
          />
          <div className={styles.actions}>
            <Button loading={evaluarMutation.isPending} size="sm" onClick={() => void handleObservar()}>
              Confirmar observación
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setObservando(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {puedeSubsanar && (
        <section aria-label={`Subsanación: ${item.requisito_nombre}`} className={styles.subsanacion}>
          <FileUpload
            hint="PDF, máximo 10 MB."
            label="Subsanar con un nuevo documento"
            onFileRemoved={descartarSubsanacion}
            onFileSelected={elegirArchivo}
            onInvalidFile={() => elegirArchivo(null)}
            onReviewChange={setArchivoConfirmado}
            requireReview
            uploadState={{
              status: estadoSubida(subsanarMutation),
              percent: progresoSubsanacion.percent,
              errorMessage: subsanarMutation.error ? describeAccionError(subsanarMutation.error) : undefined,
              onRetry: archivoSubsanacion ? () => void handleSubsanar(archivoSubsanacion) : undefined,
            }}
          />
          {/* Siempre visible, bajo la confirmación: bloqueado hasta revisar y confirmar el PDF elegido. */}
          <div className={styles.envio}>
            <Button
              disabled={!puedeEnviarSubsanacion}
              loading={subsanarMutation.isPending}
              onClick={() => void handleSubsanar(archivoElegido)}
              size="sm"
            >
              {subsanarMutation.isPending ? 'Enviando…' : 'Enviar subsanación'}
            </Button>
          </div>
        </section>
      )}
    </li>
  )
}
