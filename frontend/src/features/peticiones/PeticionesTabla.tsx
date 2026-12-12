import { Link } from 'react-router-dom'
import type { EstadoExpediente, PeticionDetalle } from '@/api/endpoints/expedientes'
import { Button } from '@/components/ui/Button'
import { DataList } from '@/components/ui/DataList'
import { ChevronRightIcon } from '@/components/ui/icons'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { AccionesDocumento, puedeDescargar, rutaDocumento } from '@/features/expediente'
import { formatFecha } from '@/lib/dates'
import { nombreRol } from '@/lib/estados'
import {
  accionDeCarga,
  puedeSolicitarEmision,
} from './accionesPeticion'
import styles from './PeticionesTabla.module.css'

type PeticionesTablaProps = {
  expedienteId: string
  numeroExpediente: string
  estadoExpediente: EstadoExpediente
  peticiones: PeticionDetalle[]
  roles: string[]
  onSolicitar: (peticion: PeticionDetalle) => void
  onCargar: (peticion: PeticionDetalle) => void
}

/**
 * FE-T501: lista adaptable de peticiones (filas en escritorio, tarjetas en
 * móvil) con estado, dependencia, acciones por rol/estado y enlace a V-06.
 */
export function PeticionesTabla({
  expedienteId,
  numeroExpediente,
  estadoExpediente,
  peticiones,
  roles,
  onSolicitar,
  onCargar,
}: PeticionesTablaProps) {
  return (
    <DataList
      emptyDescription="Este expediente no tiene peticiones registradas."
      emptyTitle="Sin peticiones"
      fields={[
        { key: 'dependencia', label: 'Responsable de trámite', render: (row) => nombreRol(row.dependencia_emisora) },
        {
          key: 'documento',
          label: 'Documento',
          render: (row) =>
            row.documento
              ? `Versión ${row.documento.version} · ${formatFecha(row.documento.fecha_carga)}`
              : 'Falta cargarlo',
        },
      ]}
      getKey={(row) => row.id}
      getTone={(row) => (row.estado_peticion === 'OBSERVADO' ? 'warning' : undefined)}
      items={peticiones}
      label="Peticiones documentales del expediente"
      renderActions={(row) => (
        <>
          {puedeSolicitarEmision(roles, estadoExpediente, row.estado_peticion) && (
            <Button aria-label={`Solicitar emisión: ${row.requisito_nombre}`} size="sm" onClick={() => onSolicitar(row)}>
              Solicitar emisión
            </Button>
          )}
          <BotonCarga accion={accionDeCarga(roles, estadoExpediente, row)} peticion={row} onCargar={onCargar} />
          {row.documento && puedeDescargar(roles, row.dependencia_emisora) && (
            <AccionesDocumento
              nombre={`${numeroExpediente}-${row.requisito_codigo}.pdf`}
              ruta={rutaDocumento(row.id)}
              titulo={row.requisito_nombre}
            />
          )}
          <Link
            aria-label={`Ver seguimiento: ${row.requisito_nombre}`}
            className={styles.enlace}
            to={`/expedientes/${expedienteId}/peticiones/${row.id}`}
          >
            Ver seguimiento
            <ChevronRightIcon size={16} />
          </Link>
        </>
      )}
      renderStatus={(row) => <StatusBadge dominio="peticion" valor={row.estado_peticion} />}
      renderSubtitle={(row) => (
        <>
          Requisito {peticiones.indexOf(row) + 1} de {peticiones.length}
          {row.observacion && <span className={styles.observacion}>Por corregir: {row.observacion.motivo}</span>}
        </>
      )}
      renderTitle={(row) => row.requisito_nombre}
    />
  )
}

function BotonCarga({
  accion,
  peticion,
  onCargar,
}: {
  accion: ReturnType<typeof accionDeCarga>
  peticion: PeticionDetalle
  onCargar: (peticion: PeticionDetalle) => void
}) {
  if (!accion) {
    return null
  }
  const texto = accion === 'corregir' ? 'Corregir documento' : peticion.documento ? 'Reemplazar' : 'Cargar documento'
  return (
    <Button
      aria-label={`${texto}: ${peticion.requisito_nombre}`}
      size="sm"
      variant={accion === 'cargar' && peticion.documento ? 'secondary' : 'primary'}
      onClick={() => onCargar(peticion)}
    >
      {texto}
    </Button>
  )
}
