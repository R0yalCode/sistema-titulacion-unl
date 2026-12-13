import { useContext, useState } from 'react'
import { AuthContext } from '@/auth/AuthContext'
import { OPERATIONAL_ROLES } from '@/auth/roles'
import { QueryErrorView } from '@/components/errors/QueryErrorView'
import { ToastContext } from '@/components/feedback/ToastProvider'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { BellIcon } from '@/components/ui/icons'
import { useMarcarNotificacionLeida, useNotificaciones } from '@/features/dashboard'
import { ListaAvisos } from './ListaAvisos'
import { filtrarAvisos, type FiltroAvisos } from './presentacion'
import styles from './NotificacionesPage.module.css'

const FILTROS: { id: FiltroAvisos; nombre: string; vacio: string }[] = [
  { id: 'pendientes', nombre: 'Por atender', vacio: 'Está al día: nada espera su respuesta.' },
  { id: 'MENSAJE', nombre: 'Mensajes', vacio: 'No ha recibido mensajes.' },
  { id: 'DOCUMENTO', nombre: 'Documentos', vacio: 'No hay avisos sobre documentos.' },
  { id: 'TAREA', nombre: 'Tareas', vacio: 'No hay tareas registradas.' },
  { id: 'INFORMATIVA', nombre: 'Información', vacio: 'No hay avisos informativos.' },
  { id: 'todas', nombre: 'Todas', vacio: 'Todavía no tiene notificaciones.' },
]

/**
 * Notificaciones del usuario (`GET /notificaciones/`). Abre en lo que espera su
 * respuesta; las anteriores siguen en las demás pestañas.
 */
export default function NotificacionesPage() {
  const auth = useContext(AuthContext)
  const toast = useContext(ToastContext)
  const query = useNotificaciones()
  const marcar = useMarcarNotificacionLeida()
  const [elegido, setElegido] = useState<FiltroAvisos | null>(null)

  const roles = auth?.user?.roles ?? []
  const esEstudiante = roles.includes('ESTUDIANTE') && !roles.some((rol) => OPERATIONAL_ROLES.includes(rol))
  const avisos = query.data?.results ?? []
  const pendientes = filtrarAvisos(avisos, 'pendientes').length
  const filtro = elegido ?? (pendientes > 0 ? 'pendientes' : 'todas')
  const visibles = filtrarAvisos(avisos, filtro)

  function marcarLeida(id: string) {
    marcar.mutate(id, {
      onError: () => toast?.showToast('No se pudo marcar la notificación como leída. Intente nuevamente.', 'danger'),
    })
  }

  let contenido
  if (query.isError) {
    contenido = <QueryErrorView error={query.error} onRetry={() => query.refetch()} />
  } else if (query.isLoading) {
    contenido = <Skeleton count={3} label="Cargando notificaciones…" />
  } else if (visibles.length === 0) {
    contenido = (
      <EmptyState description={FILTROS.find(({ id }) => id === filtro)?.vacio} title="Sin notificaciones aquí" />
    )
  } else {
    contenido = (
      <ListaAvisos
        avisos={visibles}
        esEstudiante={esEstudiante}
        marcando={marcar.isPending ? marcar.variables : null}
        onMarcarLeida={marcarLeida}
      />
    )
  }

  return (
    <div className={styles.page}>
      <header>
        <h1 className={styles.title}>Notificaciones</h1>
        <p className={styles.subtitle} role="status">
          {query.isSuccess &&
            (pendientes > 0
              ? `${pendientes} ${pendientes === 1 ? 'aviso espera' : 'avisos esperan'} su respuesta.`
              : 'Está al día: nada espera su respuesta.')}
        </p>
      </header>
      <Card icon={<BellIcon />} title="Sus avisos">
        <div aria-label="Filtrar notificaciones" className={styles.filtros} role="group">
          {FILTROS.map(({ id, nombre }) => (
            <button
              aria-pressed={filtro === id}
              className={styles.filtro}
              key={id}
              type="button"
              onClick={() => setElegido(id)}
            >
              {nombre} <span className={styles.cantidad}>{filtrarAvisos(avisos, id).length}</span>
            </button>
          ))}
        </div>
        {contenido}
      </Card>
    </div>
  )
}
