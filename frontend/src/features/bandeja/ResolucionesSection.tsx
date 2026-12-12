import { useContext, useState } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ChecklistItem } from '@/api/endpoints/checklist'
import type { EstadoExpediente, Resolucion } from '@/api/endpoints/expedientes'
import type { ApiRequestError } from '@/api/errors'
import { ToastContext } from '@/components/feedback/ToastProvider'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { FlagIcon } from '@/components/ui/icons'
import { FileUpload } from '@/components/ui/FileUpload'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Textarea } from '@/components/ui/Textarea'
import { AccionesDocumento, describeAccionError, rutaResolucion } from '@/features/expediente'
import { formatFecha } from '@/lib/dates'
import { puedeEnviarseDocumento } from '@/lib/revisionDocumento'
import { esperarConfirmacion, estadoSubida, useProgresoSubida } from '@/lib/subidas'
import { checklistCompleto, puedeDeclararAptitud, puedeEmitirInforme } from './accionesResolucion'
import { useEmitirInforme, useRegistrarDeclaratoria } from './resolucionesQueries'
import styles from './ResolucionesSection.module.css'

type ResolucionesSectionProps = {
  expedienteId: string
  estado: EstadoExpediente
  roles: string[]
  checklistQuery: UseQueryResult<ChecklistItem[], ApiRequestError>
  resoluciones: Resolucion[]
}

const NOMBRE_RESOLUCION = { informe: 'Informe de aptitud', memorando: 'Declaratoria de aptitud' }

type Resultado = { titulo: string; detalle: string }

/**
 * V-08b — Informe de aptitud (FE-T804) y declaratoria (FE-T805).
 * Incluye la lectura de las resoluciones ya emitidas que el rol puede abrir.
 */
export function ResolucionesSection({
  expedienteId,
  estado,
  roles,
  checklistQuery,
  resoluciones,
}: ResolucionesSectionProps) {
  const toast = useContext(ToastContext)
  const informeMutation = useEmitirInforme(expedienteId)
  const declaratoriaMutation = useRegistrarDeclaratoria(expedienteId)

  const [informeAbierto, setInformeAbierto] = useState(false)
  const [fundamentacion, setFundamentacion] = useState('')
  const [declaratoriaAbierta, setDeclaratoriaAbierta] = useState(false)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [archivoEnviado, setArchivoEnviado] = useState<File | null>(null)
  const [archivoConfirmado, setArchivoConfirmado] = useState<File | null>(null)
  const [declaratoriaCompletada, setDeclaratoriaCompletada] = useState(false)
  const progresoDeclaratoria = useProgresoSubida()
  const [numeroMemorando, setNumeroMemorando] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [resultado, setResultado] = useState<Resultado | null>(null)

  function cerrar() {
    setInformeAbierto(false)
    setDeclaratoriaAbierta(false)
    setError(null)
    // El FileUpload se desmonta con el modal: el archivo elegido se descarta
    // para no enviar uno que el usuario ya no ve al reabrirlo.
    setArchivo(null)
    setArchivoEnviado(null)
    setArchivoConfirmado(null)
  }

  const mostrarInforme = puedeEmitirInforme(roles, estado)
  const mostrarDeclaratoria = puedeDeclararAptitud(roles, estado)
  if (!mostrarInforme && !mostrarDeclaratoria && !resultado && resoluciones.length === 0) {
    return null
  }
  const informeHabilitado = checklistCompleto(checklistQuery.data)
  // El error del servidor pertenece al memorando enviado, no a uno elegido después.
  const errorDelArchivo = error !== null && archivo !== null && archivo === archivoEnviado

  async function confirmarInforme() {
    setError(null)
    try {
      const informe = await informeMutation.mutateAsync(fundamentacion.trim())
      cerrar()
      setResultado({
        titulo: 'Informe de aptitud emitido',
        detalle: `Providencia ${informe.numero_providencia} · dictamen ${informe.dictamen} · ${formatFecha(informe.fecha_emision)}`,
      })
      toast?.showToast('Informe de aptitud emitido.', 'success')
    } catch (accionError) {
      setError(describeAccionError(accionError))
    }
  }

  async function confirmarDeclaratoria() {
    // Sin archivo o con un envío en curso no se envía nada (evita duplicados).
    // Tampoco sin la revisión confirmada del memorando exacto que se envía.
    if (!archivo || declaratoriaMutation.isPending || !puedeEnviarseDocumento(archivo, archivoConfirmado)) {
      return
    }
    setError(null)
    setArchivoEnviado(archivo)
    progresoDeclaratoria.reiniciar()
    try {
      const declaratoria = await declaratoriaMutation.mutateAsync({
        archivo,
        numeroMemorando,
        onProgress: progresoDeclaratoria.onProgress,
      })
      // Confirmación visible solo después del 201 real del servidor.
      setDeclaratoriaCompletada(true)
      await esperarConfirmacion()
      setDeclaratoriaCompletada(false)
      cerrar()
      setResultado({
        titulo: 'Declaratoria de aptitud registrada',
        detalle: `Memorando ${declaratoria.numero_memorando} · ${formatFecha(declaratoria.fecha_declaratoria)}`,
      })
      toast?.showToast('Declaratoria de aptitud registrada.', 'success')
    } catch (accionError) {
      setError(describeAccionError(accionError))
    }
  }

  return (
    <Card icon={<FlagIcon />} title="Resoluciones">
      <div className={styles.cuerpo}>
        {resultado && (
          <Alert title={resultado.titulo} variant="success">
            {resultado.detalle}.
          </Alert>
        )}
        {resoluciones.map(({ tipo, numero, fecha }) => (
          <div className={styles.resolucion} key={tipo}>
            <p>
              <strong>{NOMBRE_RESOLUCION[tipo]}</strong>
              <span className={styles.nota}>
                {numero} · {formatFecha(fecha)}
              </span>
            </p>
            <AccionesDocumento
              nombre={`${numero}.pdf`}
              ruta={rutaResolucion(expedienteId, tipo)}
              titulo={`${NOMBRE_RESOLUCION[tipo]} ${numero}`}
            />
          </div>
        ))}
        {mostrarInforme && (
          <div className={styles.accion}>
            <Button disabled={!informeHabilitado} onClick={() => setInformeAbierto(true)}>
              Emitir informe de aptitud
            </Button>
            {!informeHabilitado && (
              <p className={styles.nota}>Disponible cuando todos los requisitos del checklist estén verificados.</p>
            )}
          </div>
        )}
        {mostrarDeclaratoria && (
          <Button onClick={() => setDeclaratoriaAbierta(true)}>Registrar declaratoria de aptitud</Button>
        )}
      </div>

      <Modal onClose={cerrar} open={informeAbierto} title="Emitir informe de aptitud">
        <div className={styles.dialogo}>
          <p>
            Dictamen: <strong>APTO</strong>. El sistema solo admite emitir el informe con dictamen apto; el expediente
            pasará a INFORME_EMITIDO.
          </p>
          <Textarea
            label="Fundamentación (opcional)"
            value={fundamentacion}
            onChange={(event) => setFundamentacion(event.target.value)}
          />
          {error && <Alert variant="danger">{error}</Alert>}
          <div className={styles.botones}>
            <Button loading={informeMutation.isPending} onClick={() => void confirmarInforme()}>
              Confirmar informe
            </Button>
            <Button disabled={informeMutation.isPending} variant="ghost" onClick={cerrar}>
              Cancelar
            </Button>
          </div>
        </div>
      </Modal>

      <Modal onClose={cerrar} open={declaratoriaAbierta} size="xl" title="Registrar declaratoria de aptitud">
        <div className={styles.dialogo}>
          <FileUpload
            hint="Memorando firmado electrónicamente, en PDF de hasta 10 MB."
            label="Memorando firmado"
            onFileRemoved={() => setArchivo(null)}
            onFileSelected={setArchivo}
            onInvalidFile={() => setArchivo(null)}
            onReviewChange={setArchivoConfirmado}
            requireReview
            uploadState={{
              status: estadoSubida(
                { isPending: declaratoriaMutation.isPending, isError: errorDelArchivo, isSuccess: false },
                declaratoriaCompletada,
              ),
              percent: progresoDeclaratoria.percent,
              errorMessage: errorDelArchivo ? (error ?? undefined) : undefined,
              onRetry: () => void confirmarDeclaratoria(),
            }}
          >
            {/* En la columna de carga: la de revisión queda para el memorando, el aviso y la casilla. */}
            <Input
              hint="Opcional: si lo deja vacío, el sistema asigna el número."
              label="Número de memorando"
              value={numeroMemorando}
              onChange={(event) => setNumeroMemorando(event.target.value)}
            />
          </FileUpload>
          {/* Con el archivo enviado, el error se muestra en su tarjeta (con "Reintentar"). */}
          {error && !errorDelArchivo && <Alert variant="danger">{error}</Alert>}
          <div className={styles.botones}>
            <Button
              disabled={!puedeEnviarseDocumento(archivo, archivoConfirmado) || declaratoriaCompletada}
              loading={declaratoriaMutation.isPending}
              onClick={() => void confirmarDeclaratoria()}
            >
              Confirmar declaratoria
            </Button>
            <Button disabled={declaratoriaMutation.isPending} variant="ghost" onClick={cerrar}>
              Cancelar
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  )
}
