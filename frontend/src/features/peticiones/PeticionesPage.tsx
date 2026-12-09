import { useContext, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { PeticionInicializada } from '@/api/endpoints/expedientes'
import { AuthContext } from '@/auth/AuthContext'
import { ToastContext } from '@/components/feedback/ToastProvider'
import { Alert } from '@/components/ui/Alert'
import { Card } from '@/components/ui/Card'
import { NotFoundState } from '@/components/ui/NotFoundState'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { DocumentIcon } from '@/components/ui/icons'
import { OPERATIONAL_ROLES } from '@/auth/roles'
import { describeAccionError, useExpedienteDetalle } from '@/features/expediente'
import { esperarConfirmacion, useProgresoSubida } from '@/lib/subidas'
import { CargarDocumentoDialog } from './CargarDocumentoDialog'
import { PeticionesTabla } from './PeticionesTabla'
import { SolicitarEmisionDialog } from './SolicitarEmisionDialog'
import { useCargarDocumento, useSolicitarEmision } from './queries'
import styles from './PeticionesPage.module.css'
import { QueryErrorView } from '@/components/errors/QueryErrorView'

/**
 * V-05 — Gestión de peticiones documentales (FE-T501…FE-T505).
 * Las peticiones llegan anidadas en `GET /expedientes/{id}/` (no existe
 * `GET /peticiones/{id}/`, BE-02) y se crean automáticamente con el
 * expediente: la vista no ofrece "crear petición" (CA-V05-05).
 */
export default function PeticionesPage() {
  const { id } = useParams<{ id: string }>()
  const auth = useContext(AuthContext)
  const toast = useContext(ToastContext)
  const roles = auth?.user?.roles ?? []

  const [aSolicitar, setASolicitar] = useState<PeticionInicializada | null>(null)
  const [aCargar, setACargar] = useState<PeticionInicializada | null>(null)
  const [solicitarError, setSolicitarError] = useState<string | null>(null)
  const [cargarError, setCargarError] = useState<string | null>(null)

  const detalleQuery = useExpedienteDetalle(id ?? '')
  const solicitarMutation = useSolicitarEmision(id ?? '')
  const cargarMutation = useCargarDocumento(id ?? '')
  const progresoCarga = useProgresoSubida()
  const [cargaCompletada, setCargaCompletada] = useState(false)

  if (!id) {
    return <NotFoundState description="No se indicó un expediente." title="Expediente no encontrado" />
  }

  if (detalleQuery.isLoading) {
    return <Skeleton count={4} label="Cargando peticiones…" />
  }

  if (detalleQuery.isError) {
    return (
      <QueryErrorView
        error={detalleQuery.error}
        notFoundMessage="El expediente no existe o no está disponible para su cuenta."
        notFoundTitle="Expediente no encontrado"
        onRetry={() => detalleQuery.refetch()}
      />
    )
  }

  const expediente = detalleQuery.data
  if (!expediente) {
    return null
  }

  function abrirSolicitud(peticion: PeticionInicializada) {
    setSolicitarError(null)
    setASolicitar(peticion)
  }

  function abrirCarga(peticion: PeticionInicializada) {
    setCargarError(null)
    setCargaCompletada(false)
    progresoCarga.reiniciar()
    setACargar(peticion)
  }

  async function confirmarSolicitud(peticion: PeticionInicializada) {
    setSolicitarError(null)
    try {
      await solicitarMutation.mutateAsync(peticion.id)
      setASolicitar(null)
      toast?.showToast(`Emisión solicitada: ${peticion.requisito_nombre}.`, 'success')
    } catch (error) {
      setSolicitarError(describeAccionError(error))
    }
  }

  async function confirmarCarga(peticion: PeticionInicializada, archivo: File) {
    // Evita un segundo envío si ya hay uno en curso (doble clic o "Reintentar").
    if (cargarMutation.isPending) {
      return
    }
    setCargarError(null)
    progresoCarga.reiniciar()
    try {
      const documento = await cargarMutation.mutateAsync({
        peticionId: peticion.id,
        archivo,
        onProgress: progresoCarga.onProgress,
      })
      // Confirmación visible solo después del 201 real del servidor.
      setCargaCompletada(true)
      await esperarConfirmacion()
      setACargar(null)
      toast?.showToast(`Documento cargado (versión ${documento.version}).`, 'success')
    } catch (error) {
      setCargarError(describeAccionError(error))
    }
  }

  const soloEstudiante = roles.includes('ESTUDIANTE') && !roles.some((rol) => OPERATIONAL_ROLES.includes(rol))
  const migas = soloEstudiante
    ? [{ label: 'Inicio', to: '/estudiante' }, { label: 'Mi trámite', to: `/expedientes/${id}` }, { label: 'Documentos' }]
    : [
        { label: 'Bandeja de trabajo', to: '/bandeja' },
        { label: expediente.numero_expediente, to: `/expedientes/${id}` },
        { label: 'Peticiones' },
      ]

  return (
    <div className={styles.page}>
      <Breadcrumbs items={migas} />
      <header className={styles.header}>
        <h1 className={styles.title}>Peticiones documentales</h1>
        <p className={styles.subtitle}>
          Expediente <strong>{expediente.numero_expediente}</strong>
          <StatusBadge dominio="expediente" valor={expediente.estado} />
        </p>
      </header>

      <Alert title="Las peticiones se generan automáticamente">
        Cada expediente se crea con sus peticiones documentales; no es posible crear peticiones manualmente.{' '}
        <Link to={`/expedientes/${id}`}>Volver al expediente</Link>
      </Alert>

      <Card icon={<DocumentIcon />} title="Requisitos y peticiones">
        <PeticionesTabla
          estadoExpediente={expediente.estado}
          expedienteId={id}
          numeroExpediente={expediente.numero_expediente}
          peticiones={expediente.peticiones}
          roles={roles}
          onCargar={abrirCarga}
          onSolicitar={abrirSolicitud}
        />
      </Card>

      <SolicitarEmisionDialog
        error={solicitarError}
        peticion={aSolicitar}
        submitting={solicitarMutation.isPending}
        onClose={() => setASolicitar(null)}
        onConfirm={(peticion) => void confirmarSolicitud(peticion)}
      />
      <CargarDocumentoDialog
        key={aCargar?.id ?? 'cerrado'}
        error={cargarError}
        peticion={aCargar}
        completed={cargaCompletada}
        submitting={cargarMutation.isPending}
        uploadPercent={progresoCarga.percent}
        onClose={() => setACargar(null)}
        onConfirm={(peticion, archivo) => void confirmarCarga(peticion, archivo)}
      />
    </div>
  )
}
