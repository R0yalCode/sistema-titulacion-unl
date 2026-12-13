import { useContext } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AuthContext } from '@/auth/AuthContext'
import { Alert } from '@/components/ui/Alert'
import { Card } from '@/components/ui/Card'
import { NotFoundState } from '@/components/ui/NotFoundState'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { DocumentIcon } from '@/components/ui/icons'
import { OPERATIONAL_ROLES } from '@/auth/roles'
import { useExpedienteDetalle } from '@/features/expediente'
import { GestionPeticiones } from './GestionPeticiones'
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
  const roles = auth?.user?.roles ?? []

  const detalleQuery = useExpedienteDetalle(id ?? '')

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
        <GestionPeticiones expediente={expediente} roles={roles} />
      </Card>
    </div>
  )
}
