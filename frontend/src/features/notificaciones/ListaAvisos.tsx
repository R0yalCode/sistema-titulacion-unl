import { Link } from 'react-router-dom'
import type { NotificacionInterna } from '@/api/endpoints/notificaciones'
import { Button } from '@/components/ui/Button'
import { ArrowRightIcon, CheckCircleIcon } from '@/components/ui/icons'
import { formatFechaHora } from '@/lib/dates'
import { destinoAviso, presentarAviso } from './presentacion'
import styles from './ListaAvisos.module.css'

type ListaAvisosProps = {
  avisos: NotificacionInterna[]
  esEstudiante: boolean
  /** Sin esta función la lista es un resumen: no ofrece marcar como leída. */
  onMarcarLeida?: (id: string) => void
  marcando?: string | null
}

/** Avisos con su icono, qué se espera del usuario y el enlace para atenderlo. */
export function ListaAvisos({ avisos, esEstudiante, onMarcarLeida, marcando }: ListaAvisosProps) {
  return (
    <ul className={styles.lista}>
      {avisos.map((aviso) => {
        const { Icono, etiqueta, accion } = presentarAviso(aviso)
        const atendida = aviso.atendida_en !== null && aviso.categoria !== 'MENSAJE'
        const clases = [styles.aviso, styles[aviso.categoria], !aviso.leida && styles.nueva, atendida && styles.atendida]
        return (
          <li className={clases.filter(Boolean).join(' ')} key={aviso.id}>
            <span aria-hidden="true" className={styles.icono}>
              {atendida ? <CheckCircleIcon size={22} /> : <Icono size={22} />}
            </span>
            <div className={styles.cuerpo}>
              <p className={styles.etiqueta}>
                {atendida ? 'Atendida' : etiqueta}
                {!aviso.leida && <span className={styles.sinLeer}>Sin leer</span>}
              </p>
              <p className={styles.titulo}>{aviso.titulo}</p>
              <p className={styles.texto}>{aviso.mensaje}</p>
              <p className={styles.meta}>
                {aviso.expediente_numero && <>{aviso.expediente_numero} · </>}
                <time dateTime={aviso.fecha_creacion}>{formatFechaHora(aviso.fecha_creacion)}</time>
              </p>
            </div>
            <div className={styles.acciones}>
              <Link
                aria-label={`${atendida ? 'Ver expediente' : accion}: ${aviso.titulo}`}
                className={styles.enlace}
                to={destinoAviso(aviso, esEstudiante)}
                onClick={() => {
                  // Un mensaje se marca al abrirlo, en su propia pantalla.
                  if (!aviso.leida && aviso.categoria !== 'MENSAJE') {
                    onMarcarLeida?.(aviso.id)
                  }
                }}
              >
                {atendida ? 'Ver expediente' : accion}
                <ArrowRightIcon size={16} />
              </Link>
              {onMarcarLeida && !aviso.leida && aviso.categoria !== 'MENSAJE' && (
                <Button
                  aria-label={`Marcar como leída: ${aviso.titulo}`}
                  loading={marcando === aviso.id}
                  size="sm"
                  variant="ghost"
                  onClick={() => onMarcarLeida(aviso.id)}
                >
                  Marcar como leída
                </Button>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
