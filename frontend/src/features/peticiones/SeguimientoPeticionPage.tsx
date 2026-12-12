import { useContext } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AuthContext } from '@/auth/AuthContext'
import { Alert } from '@/components/ui/Alert'
import { Card } from '@/components/ui/Card'
import { NotFoundState } from '@/components/ui/NotFoundState'
import { ArrowLeftIcon, DocumentIcon, InfoIcon } from '@/components/ui/icons'
import { Skeleton } from '@/components/ui/Skeleton'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { AccionesDocumento, puedeDescargar, rutaDocumento, useExpedienteDetalle } from '@/features/expediente'
import { formatFecha, formatFechaHora } from '@/lib/dates'
import { nombreRol, presentarEstado } from '@/lib/estados'
import { buscarPeticion, describirEstadoPeticion } from './seguimiento'
import styles from './SeguimientoPeticionPage.module.css'
import { QueryErrorView } from '@/components/errors/QueryErrorView'

/**
 * V-06 — Seguimiento de petición (FE-T601…FE-T604).
 * Muestra solo datos reales: la petición sale del detalle del expediente
 * (no existe `GET /peticiones/{id}/`, BE-02), con la versión vigente del
 * documento y sin hitos inferidos.
 */
export default function SeguimientoPeticionPage() {
  const { id, peticionId } = useParams<{ id: string; peticionId: string }>()
  const auth = useContext(AuthContext)
  const roles = auth?.user?.roles ?? []
  const detalleQuery = useExpedienteDetalle(id ?? '')

  const enlacesSalida = id ? (
    <nav aria-label="Navegación de la petición" className={styles.enlaces}>
      <Link className={styles.enlace} to={`/expedientes/${id}/peticiones`}>
        <ArrowLeftIcon size={16} />
        Volver a las peticiones
      </Link>
      <Link className={styles.enlace} to={`/expedientes/${id}`}>
        Volver al expediente
      </Link>
    </nav>
  ) : null

  if (!id || !peticionId) {
    return <NotFoundState description="No se indicó la petición." title="Petición no encontrada" />
  }

  if (detalleQuery.isLoading) {
    return <Skeleton count={3} label="Cargando petición…" variant="card" />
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

  const peticion = buscarPeticion(expediente.peticiones, peticionId)
  if (!peticion) {
    return (
      <div className={styles.page}>
        <NotFoundState
          description="La petición no pertenece a este expediente o no está disponible para su cuenta."
          title="Petición no encontrada"
        />
        {enlacesSalida}
      </div>
    )
  }

  const { documento } = peticion

  return (
    <div className={styles.page}>
      {enlacesSalida}
      <header className={styles.header}>
        <p className={styles.eyebrow}>Petición documental · {expediente.numero_expediente}</p>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>{peticion.requisito_nombre}</h1>
          <StatusBadge dominio="peticion" valor={peticion.estado_peticion} />
        </div>
      </header>

      {peticion.observacion && (
        <Alert title="Documento observado" variant="warning">
          {peticion.observacion.motivo}
        </Alert>
      )}

      <Card icon={<InfoIcon />} title="Resumen de la petición">
        <dl className={styles.datos}>
          <div>
            <dt>Estado actual</dt>
            <dd>{describirEstadoPeticion(peticion.estado_peticion)}</dd>
          </div>
          <div>
            <dt>Requisito</dt>
            <dd>
              {peticion.requisito_nombre} <span className={styles.codigo}>({peticion.requisito_codigo})</span>
            </dd>
          </div>
          <div>
            <dt>Responsable de trámite</dt>
            <dd>{nombreRol(peticion.dependencia_emisora)}</dd>
          </div>
          <div>
            <dt>Expediente</dt>
            <dd>
              {expediente.numero_expediente} · {presentarEstado('expediente', expediente.estado).label}
            </dd>
          </div>
          <div>
            <dt>Fecha de registro</dt>
            <dd>{formatFecha(expediente.fecha_creacion)} (creada junto con el expediente)</dd>
          </div>
        </dl>
      </Card>

      <Card icon={<DocumentIcon />} title="Documento">
        {documento ? (
          <div className={styles.documento}>
            <div>
              <p>{documento.nombre_original}</p>
              <p className={styles.nota}>
                Versión {documento.version} · cargada por {documento.subido_por} el{' '}
                {formatFechaHora(documento.fecha_carga)}
              </p>
            </div>
            {puedeDescargar(roles, peticion.dependencia_emisora) ? (
              <AccionesDocumento
                nombre={`${expediente.numero_expediente}-${peticion.requisito_codigo}.pdf`}
                ruta={rutaDocumento(peticion.id)}
                titulo={peticion.requisito_nombre}
              />
            ) : (
              <p>Su rol no tiene acceso a este documento.</p>
            )}
          </div>
        ) : (
          <p>Todavía no hay un documento cargado para esta petición.</p>
        )}
      </Card>
    </div>
  )
}
