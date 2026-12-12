import { useEffect, useRef, useState, type FormEvent } from 'react'
import { QueryErrorView } from '@/components/errors/QueryErrorView'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Skeleton } from '@/components/ui/Skeleton'
import { Textarea } from '@/components/ui/Textarea'
import { SendIcon } from '@/components/ui/icons'
import { describeAccionError } from '@/features/expediente'
import { formatFechaHora } from '@/lib/dates'
import { nombreRol } from '@/lib/estados'
import { useConversacion, useMarcarMensaje, useResponderMensaje } from './queries'
import styles from './Conversacion.module.css'

type ConversacionProps = {
  /** Cualquier mensaje de la conversación. */
  id: string
  /** Tras dejarla pendiente: si siguiera abierta volvería a marcarse como leída. */
  onPendiente: () => void
}

/** Historial con un compañero. Abrirlo marca como leído lo recibido. */
export function Conversacion({ id, onPendiente }: ConversacionProps) {
  const query = useConversacion(id)
  const marcar = useMarcarMensaje()
  const responder = useResponderMensaje()
  const [respuesta, setRespuesta] = useState('')
  const marcados = useRef(new Set<string>())
  const mensajes = query.data

  const { mutate } = marcar
  useEffect(() => {
    for (const mensaje of mensajes ?? []) {
      // Una sola vez por mensaje, también si la respuesta tarda en llegar.
      if (!mensaje.propio && !mensaje.leido_en && !marcados.current.has(mensaje.id)) {
        marcados.current.add(mensaje.id)
        mutate({ id: mensaje.id, leido: true })
      }
    }
  }, [mensajes, mutate])

  if (query.isError) {
    return (
      <QueryErrorView
        error={query.error}
        notFoundMessage="El mensaje no existe o no pertenece a su cuenta."
        notFoundTitle="Mensaje no encontrado"
        onRetry={() => query.refetch()}
      />
    )
  }
  const primero = mensajes?.[0]
  const ultimo = mensajes?.at(-1)
  if (!mensajes || !primero || !ultimo) {
    return <Skeleton count={3} label="Cargando conversación…" />
  }

  const otro = primero.propio ? primero.destinatario : primero.remitente
  const ultimoRecibido = mensajes.findLast((mensaje) => !mensaje.propio)

  async function enviarRespuesta(event: FormEvent) {
    event.preventDefault()
    if (!respuesta.trim() || responder.isPending || !ultimo) {
      return
    }
    try {
      await responder.mutateAsync({ id: ultimo.id, cuerpo: respuesta.trim() })
      setRespuesta('')
    } catch {
      // El motivo se muestra con responder.error; lo escrito no se pierde.
    }
  }

  return (
    <article aria-labelledby="conversacion-asunto" className={styles.conversacion}>
      <header className={styles.cabecera}>
        <div>
          <h2 className={styles.asunto} id="conversacion-asunto">
            {primero.asunto}
          </h2>
          <p className={styles.con}>
            Con <strong>{otro.nombre}</strong> · {otro.roles.map(nombreRol).join(', ')}
          </p>
        </div>
        {ultimoRecibido && (
          <Button
            loading={marcar.isPending && marcar.variables?.leido === false}
            size="sm"
            variant="ghost"
            onClick={() => marcar.mutate({ id: ultimoRecibido.id, leido: false }, { onSuccess: onPendiente })}
          >
            Dejar pendiente
          </Button>
        )}
      </header>
      <ol aria-label="Historial de la conversación" className={styles.historial}>
        {mensajes.map((mensaje) => (
          <li className={mensaje.propio ? `${styles.mensaje} ${styles.propio}` : styles.mensaje} key={mensaje.id}>
            <p className={styles.autor}>
              <strong>{mensaje.propio ? 'Usted' : mensaje.remitente.nombre}</strong>
              <time dateTime={mensaje.enviado_en}>{formatFechaHora(mensaje.enviado_en)}</time>
            </p>
            <p className={styles.texto}>{mensaje.cuerpo}</p>
            {mensaje.propio && (
              <p className={styles.lectura}>
                {mensaje.leido_en ? `Leído el ${formatFechaHora(mensaje.leido_en)}` : 'Sin leer todavía'}
              </p>
            )}
          </li>
        ))}
      </ol>
      <form className={styles.respuesta} onSubmit={(event) => void enviarRespuesta(event)}>
        <Textarea
          label={`Responder a ${otro.nombre}`}
          maxLength={5000}
          rows={3}
          value={respuesta}
          onChange={(event) => setRespuesta(event.target.value)}
        />
        {responder.error && <Alert variant="danger">{describeAccionError(responder.error)}</Alert>}
        <Button disabled={!respuesta.trim()} loading={responder.isPending} type="submit">
          <SendIcon size={16} />
          Responder
        </Button>
      </form>
    </article>
  )
}
