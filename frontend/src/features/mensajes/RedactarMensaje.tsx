import { useDeferredValue, useId, useState, type FormEvent } from 'react'
import type { Mensaje, Participante } from '@/api/endpoints/mensajes'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Textarea } from '@/components/ui/Textarea'
import { describeAccionError } from '@/features/expediente'
import { nombreRol } from '@/lib/estados'
import { useDestinatarios, useEnviarMensaje } from './queries'
import styles from './RedactarMensaje.module.css'

type RedactarMensajeProps = {
  /** Destinatario ya elegido (p. ej. «Escribir al estudiante» desde su expediente). */
  para?: Participante
  asunto?: string
  onCerrar: () => void
  onEnviado: (mensaje: Mensaje) => void
}

export function RedactarMensaje({ para, asunto: asuntoInicial = '', onCerrar, onEnviado }: RedactarMensajeProps) {
  const enviar = useEnviarMensaje()
  const [destinatario, setDestinatario] = useState<Participante | null>(para ?? null)
  const [asunto, setAsunto] = useState(asuntoInicial)
  const [cuerpo, setCuerpo] = useState('')
  const completo = destinatario !== null && asunto.trim() !== '' && cuerpo.trim() !== ''

  async function enviarMensaje(event: FormEvent) {
    event.preventDefault()
    if (!completo || enviar.isPending) {
      return
    }
    try {
      onEnviado(await enviar.mutateAsync({ destinatario: destinatario.id, asunto: asunto.trim(), cuerpo: cuerpo.trim() }))
    } catch {
      // El motivo se muestra con enviar.error; lo escrito no se pierde.
    }
  }

  return (
    <Modal
      open
      description="Llega a su bandeja dentro del sistema; no se envía por correo."
      size="lg"
      title="Nuevo mensaje"
      onClose={enviar.isPending ? () => undefined : onCerrar}
    >
      <form className={styles.formulario} onSubmit={(event) => void enviarMensaje(event)}>
        {destinatario ? (
          <div className={styles.elegido}>
            <p>
              <span className={styles.etiqueta}>Para</span>
              <strong>{destinatario.nombre}</strong> · {destinatario.roles.map(nombreRol).join(', ')}
            </p>
            <Button disabled={enviar.isPending} size="sm" variant="ghost" onClick={() => setDestinatario(null)}>
              Cambiar
            </Button>
          </div>
        ) : (
          <BuscarDestinatario onElegir={setDestinatario} />
        )}
        <Input
          required
          label="Asunto"
          maxLength={150}
          value={asunto}
          onChange={(event) => setAsunto(event.target.value)}
        />
        <Textarea
          required
          label="Mensaje"
          maxLength={5000}
          rows={7}
          value={cuerpo}
          onChange={(event) => setCuerpo(event.target.value)}
        />
        {enviar.error && <Alert variant="danger">{describeAccionError(enviar.error)}</Alert>}
        <div className={styles.acciones}>
          <Button disabled={enviar.isPending} variant="secondary" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button disabled={!completo} loading={enviar.isPending} type="submit">
            Enviar mensaje
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function BuscarDestinatario({ onElegir }: { onElegir: (participante: Participante) => void }) {
  const [texto, setTexto] = useState('')
  const busqueda = useDeferredValue(texto.trim())
  const query = useDestinatarios(busqueda)
  const resultadosId = useId()
  const resultados = query.data?.results ?? []
  const restantes = (query.data?.count ?? 0) - resultados.length

  return (
    <div className={styles.buscador}>
      <Input
        required
        aria-controls={resultadosId}
        autoComplete="off"
        hint="Busque por nombre o apellido."
        label="Para"
        type="search"
        value={texto}
        onChange={(event) => setTexto(event.target.value)}
      />
      <div id={resultadosId}>
        {query.isError ? (
          <Alert variant="danger">{describeAccionError(query.error)}</Alert>
        ) : (
          <>
            <p className="sr-only" role="status">
              {query.isSuccess && `${query.data.count} usuarios encontrados`}
            </p>
            {query.isSuccess && resultados.length === 0 && (
              <p className={styles.vacio}>Nadie coincide con «{busqueda}».</p>
            )}
            <ul className={styles.resultados}>
              {resultados.map((participante) => (
                <li key={participante.id}>
                  <button type="button" onClick={() => onElegir(participante)}>
                    <strong>{participante.nombre}</strong>
                    <span>{participante.roles.map(nombreRol).join(', ')}</span>
                  </button>
                </li>
              ))}
            </ul>
            {restantes > 0 && <p className={styles.vacio}>Hay {restantes} más: siga escribiendo para acotar.</p>}
          </>
        )}
      </div>
    </div>
  )
}
