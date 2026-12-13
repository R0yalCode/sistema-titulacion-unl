import { useContext, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { Carpeta, Participante } from '@/api/endpoints/mensajes'
import { QueryErrorView } from '@/components/errors/QueryErrorView'
import { ToastContext } from '@/components/feedback/ToastProvider'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'
import { Skeleton } from '@/components/ui/Skeleton'
import { ArrowLeftIcon, MailIcon } from '@/components/ui/icons'
import { formatFechaHora } from '@/lib/dates'
import { nombreRol } from '@/lib/estados'
import { Conversacion } from './Conversacion'
import { RedactarMensaje } from './RedactarMensaje'
import { useMensajes } from './queries'
import styles from './MensajesPage.module.css'

const PAGINA = 20
const CARPETAS: { id: Carpeta; nombre: string; vacio: string }[] = [
  { id: 'recibidos', nombre: 'Recibidos', vacio: 'Todavía no ha recibido mensajes.' },
  { id: 'enviados', nombre: 'Enviados', vacio: 'Todavía no ha enviado mensajes.' },
]

/** Estado de navegación para abrir la página con un mensaje ya dirigido. */
export type EstadoRedactar = { redactar?: { para: Participante; asunto?: string } }

/**
 * Mensajería interna (`/mensajes` y `/estudiante/mensajes`). En escritorio, la
 * bandeja y la conversación van juntas; en pantallas estrechas, una cada vez.
 */
export default function MensajesPage() {
  const { id } = useParams<{ id: string }>()
  const { pathname, state } = useLocation() as { pathname: string; state: EstadoRedactar | null }
  const base = pathname.replace(/\/mensajes.*$/, '/mensajes')
  const navigate = useNavigate()
  const toast = useContext(ToastContext)
  const [params] = useSearchParams()
  const carpeta: Carpeta = params.get('carpeta') === 'enviados' ? 'enviados' : 'recibidos'
  const [pagina, setPagina] = useState({ carpeta, numero: 1 })
  const numero = pagina.carpeta === carpeta ? pagina.numero : 1
  const query = useMensajes(carpeta, numero)
  const [redactando, setRedactando] = useState(Boolean(state?.redactar))
  const consulta = carpeta === 'enviados' ? '?carpeta=enviados' : ''

  let listado
  if (query.isError) {
    listado = <QueryErrorView error={query.error} onRetry={() => query.refetch()} />
  } else if (!query.data) {
    listado = <Skeleton count={4} label="Cargando mensajes…" />
  } else if (query.data.count === 0) {
    listado = <EmptyState description={CARPETAS.find((c) => c.id === carpeta)?.vacio} title="Sin mensajes" />
  } else {
    listado = (
      <>
        <ul aria-label={carpeta === 'enviados' ? 'Mensajes enviados' : 'Mensajes recibidos'} className={styles.lista}>
          {query.data.results.map((mensaje) => {
            const otro = mensaje.propio ? mensaje.destinatario : mensaje.remitente
            const pendiente = !mensaje.propio && !mensaje.leido_en
            return (
              <li key={mensaje.id}>
                <Link
                  aria-current={mensaje.id === id ? 'true' : undefined}
                  className={pendiente ? `${styles.fila} ${styles.pendiente}` : styles.fila}
                  to={`${base}/${mensaje.id}${consulta}`}
                >
                  <span className={styles.persona}>
                    {mensaje.propio && 'Para '}
                    <strong>{otro.nombre}</strong>
                    {pendiente && <span className={styles.marca}>Sin leer</span>}
                  </span>
                  <span className={styles.rol}>{otro.roles.map(nombreRol).join(', ')}</span>
                  <span className={styles.asunto}>{mensaje.asunto}</span>
                  <time className={styles.fecha} dateTime={mensaje.enviado_en}>
                    {formatFechaHora(mensaje.enviado_en)}
                  </time>
                </Link>
              </li>
            )
          })}
        </ul>
        <Pagination
          count={query.data.count}
          page={numero}
          pageSize={PAGINA}
          onPageChange={(nueva) => setPagina({ carpeta, numero: nueva })}
        />
      </>
    )
  }

  return (
    <div className={styles.page}>
      <header className={styles.cabecera}>
        <div>
          <h1 className={styles.title}>Mensajes</h1>
          <p className={styles.subtitle}>Solo usted y la otra persona pueden leer cada conversación.</p>
        </div>
        <Button onClick={() => setRedactando(true)}>
          <MailIcon size={18} />
          Nuevo mensaje
        </Button>
      </header>

      <div className={id ? `${styles.rejilla} ${styles.conDetalle}` : styles.rejilla}>
        <div className={styles.bandeja}>
          <Card>
            <nav aria-label="Carpetas" className={styles.carpetas}>
              {CARPETAS.map((opcion) => (
                <Link
                  aria-current={opcion.id === carpeta ? 'page' : undefined}
                  key={opcion.id}
                  to={opcion.id === 'enviados' ? `${base}?carpeta=enviados` : base}
                >
                  {opcion.nombre}
                </Link>
              ))}
            </nav>
            {listado}
          </Card>
        </div>
        <div className={styles.detalle}>
          <Card>
            {id ? (
              <>
                <Link className={styles.volver} to={`${base}${consulta}`}>
                  <ArrowLeftIcon size={16} />
                  Volver a la bandeja
                </Link>
                <Conversacion id={id} key={id} onPendiente={() => void navigate(`${base}${consulta}`)} />
              </>
            ) : (
              <EmptyState description="Elija un mensaje de la bandeja o escriba uno nuevo." title="Ningún mensaje abierto" />
            )}
          </Card>
        </div>
      </div>

      {redactando && (
        <RedactarMensaje
          asunto={state?.redactar?.asunto}
          para={state?.redactar?.para}
          onCerrar={() => {
            setRedactando(false)
            // Al recargar no debe volver a abrirse.
            void navigate(`${pathname}${consulta}`, { replace: true, state: null })
          }}
          onEnviado={(mensaje) => {
            setRedactando(false)
            toast?.showToast(`Mensaje enviado a ${mensaje.destinatario.nombre}.`, 'success')
            void navigate(`${base}/${mensaje.id}?carpeta=enviados`, { state: null })
          }}
        />
      )}
    </div>
  )
}
