import { useContext, useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { PerfilUsuario } from '@/api/endpoints/perfil'
import { ApiRequestError } from '@/api/errors'
import { ToastContext } from '@/components/feedback/ToastProvider'
import { nombreCorto } from '@/components/layout/nombreVisible'
import { CabeceraPerfil } from '@/components/perfil/CabeceraPerfil'
import { SelectorAccesorio } from '@/components/perfil/SelectorAccesorio'
import { SelectorBanner } from '@/components/perfil/SelectorBanner'
import { Alert } from '@/components/ui/Alert'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { Modal } from '@/components/ui/Modal'
import { RecorteFotografia } from '@/components/ui/RecorteFotografia'
import { Spinner } from '@/components/ui/Spinner'
import { AwardIcon, FlagIcon, UserIcon } from '@/components/ui/icons'
import { buscarAccesorio, type AccesorioId } from '@/lib/accesorios'
import { buscarBanner, type BannerId } from '@/lib/banners'
import { nombreRol } from '@/lib/estados'
import { ACCEPT_FOTO, validarFotografia } from '@/lib/fotoPerfil'
import { AVISO_PERSONALIZACION_NO_DISPONIBLE, mensajeError } from './mensajes'
import { useFotoPerfil, usePerfil, usePersonalizarPerfil, useQuitarFotoPerfil, useSubirFotoPerfil } from './queries'
import styles from './EditarPerfilPage.module.css'

/** Cambio de fotografía pendiente de guardar. */
type FotoPendiente =
  | { tipo: 'ninguno' }
  | { tipo: 'nueva'; recorte: File; url: string; archivo: string }
  | { tipo: 'quitar' }

const SIN_CAMBIO_FOTO: FotoPendiente = { tipo: 'ninguno' }

/**
 * Edición del perfil (N4): fotografía, accesorio del avatar y banner. Nada se
 * envía hasta «Guardar cambios»; mientras tanto la vista previa usa el mismo
 * componente que la vista principal.
 */
export default function EditarPerfilPage() {
  const perfil = usePerfil()
  const navigate = useNavigate()
  const rutaPerfil = useLocation().pathname.replace(/\/editar\/?$/, '')

  return (
    <div className={styles.page}>
      <Breadcrumbs items={[{ label: 'Mi perfil', to: rutaPerfil }, { label: 'Editar perfil' }]} />
      <header>
        <h1 className={styles.title}>Editar perfil</h1>
        <p className={styles.subtitle}>
          Personaliza tu fotografía, tu avatar y tu banner. Nada cambia hasta que guardes.
        </p>
      </header>

      {perfil.data ? (
        <FormularioPerfil datos={perfil.data} onSalir={() => void navigate(rutaPerfil)} />
      ) : perfil.disponibilidad === 'cargando' ? (
        <Spinner label="Cargando tu perfil…" />
      ) : (
        <div className={styles.sinFormulario}>
          {perfil.disponibilidad === 'no_disponible' ? (
            <Alert variant="info">{AVISO_PERSONALIZACION_NO_DISPONIBLE}</Alert>
          ) : (
            <Alert title="No se pudo cargar tu perfil" variant="danger">
              {perfil.error && mensajeError(perfil.error)}
            </Alert>
          )}
          <div className={styles.fila}>
            {perfil.disponibilidad === 'error' && (
              <Button onClick={() => void perfil.refetch()}>Reintentar</Button>
            )}
            <Button onClick={() => void navigate(rutaPerfil)} variant="secondary">
              Volver a Mi perfil
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

function FormularioPerfil({ datos, onSalir }: { datos: PerfilUsuario; onSalir: () => void }) {
  const toast = useContext(ToastContext)
  const fotoGuardada = useFotoPerfil(datos)
  const subirFoto = useSubirFotoPerfil()
  const quitarFoto = useQuitarFotoPerfil()
  const personalizar = usePersonalizarPerfil()
  const { confirm, dialog } = useConfirm()

  // Un identificador retirado del catálogo equivale a «sin accesorio».
  const accesorioGuardado = buscarAccesorio(datos.accesorio)?.id ?? null
  const bannerGuardado = buscarBanner(datos.banner)?.id ?? null
  // `undefined` = sin tocar: se muestra lo guardado.
  const [accesorioElegido, setAccesorio] = useState<AccesorioId | null | undefined>(undefined)
  const [bannerElegido, setBanner] = useState<BannerId | null | undefined>(undefined)
  const accesorio = accesorioElegido === undefined ? accesorioGuardado : accesorioElegido
  const banner = bannerElegido === undefined ? bannerGuardado : bannerElegido

  const [foto, setFoto] = useState<FotoPendiente>(SIN_CAMBIO_FOTO)
  const [porRecortar, setPorRecortar] = useState<File | null>(null)
  const [errorFoto, setErrorFoto] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [errorGuardar, setErrorGuardar] = useState<{ titulo: string; detalle: string } | null>(null)
  const entradaFoto = useRef<HTMLInputElement>(null)
  const formatosId = useId()

  // La URL de objeto del recorte se libera al sustituirlo o al salir.
  const urlRecorte = foto.tipo === 'nueva' ? foto.url : null
  useEffect(
    () => () => {
      if (urlRecorte) {
        URL.revokeObjectURL(urlRecorte)
      }
    },
    [urlRecorte],
  )

  const nombre = nombreCorto(datos.nombres, datos.apellidos) ?? datos.nombre_completo ?? datos.roles.map(nombreRol).join(' · ')
  const tieneFoto = datos.foto !== null
  const fotoUrl = foto.tipo === 'nueva' ? foto.url : foto.tipo === 'quitar' || !tieneFoto ? null : (fotoGuardada.data ?? null)
  const cambiaPersonalizacion = accesorio !== accesorioGuardado || banner !== bannerGuardado
  const hayCambios = foto.tipo !== 'ninguno' || cambiaPersonalizacion

  async function elegirFoto(event: ChangeEvent<HTMLInputElement>) {
    const archivo = event.target.files?.[0]
    event.target.value = '' // permite volver a elegir el mismo archivo
    if (!archivo) {
      return
    }
    const resultado = await validarFotografia(archivo)
    setErrorFoto(resultado.valida ? null : resultado.mensaje)
    if (resultado.valida) {
      setPorRecortar(archivo)
    }
  }

  function aplicarRecorte(recorte: File) {
    setFoto({ tipo: 'nueva', recorte, url: URL.createObjectURL(recorte), archivo: porRecortar?.name ?? recorte.name })
    setPorRecortar(null)
  }

  async function cancelar() {
    if (hayCambios) {
      const descartar = await confirm({
        title: '¿Descartar los cambios?',
        description: 'Tu perfil quedará como estaba antes de editarlo.',
        confirmLabel: 'Descartar cambios',
        cancelLabel: 'Seguir editando',
        tone: 'danger',
      })
      if (!descartar) {
        return
      }
    }
    onSalir()
  }

  /**
   * La fotografía y la personalización son dos peticiones distintas. Si la
   * segunda falla, la primera ya quedó guardada: se dice así y el reintento
   * envía solo lo que falta.
   */
  async function guardar(event: FormEvent) {
    event.preventDefault()
    if (!hayCambios || guardando) {
      return
    }
    setGuardando(true)
    setErrorGuardar(null)
    let fotoLista = false
    try {
      if (foto.tipo !== 'ninguno') {
        await (foto.tipo === 'nueva' ? subirFoto.mutateAsync({ foto: foto.recorte }) : quitarFoto.mutateAsync())
        fotoLista = true
        setFoto(SIN_CAMBIO_FOTO)
      }
      if (cambiaPersonalizacion) {
        await personalizar.mutateAsync({ accesorio, banner })
      }
      toast?.showToast('Perfil actualizado.', 'success')
      onSalir()
    } catch (error) {
      setErrorGuardar({
        titulo: fotoLista
          ? 'La fotografía se actualizó, pero el accesorio y el banner no se guardaron'
          : 'No se guardaron los cambios',
        detalle: error instanceof ApiRequestError ? mensajeError(error) : 'Ocurrió un error inesperado. Inténtalo de nuevo.',
      })
      setGuardando(false)
    }
  }

  return (
    <>
      {dialog}
      <form aria-busy={guardando} className={styles.rejilla} onSubmit={(event) => void guardar(event)}>
        <section aria-label="Vista previa del perfil" className={styles.previa}>
          <p className={styles.etiqueta}>Vista previa</p>
          <CabeceraPerfil
            accesorio={accesorio}
            banner={banner}
            compacta
            correo={datos.email}
            fotoUrl={fotoUrl}
            nombre={nombre}
            nombreCompleto={datos.nombre_completo}
            rol={datos.roles.map(nombreRol).join(' · ')}
          />
          <p aria-live="polite" className={styles.estado}>
            {hayCambios ? 'Tienes cambios sin guardar.' : 'Así se ve tu perfil ahora.'}
          </p>
        </section>

        <div className={styles.secciones}>
          <Card
            description="Selecciona una imagen, ajústala al formato circular y visualiza cómo quedará antes de guardar los cambios."
            icon={<UserIcon />}
            id="editar-fotografia"
            title="Fotografía de perfil"
          >
            <input
              accept={ACCEPT_FOTO}
              aria-hidden="true"
              className="sr-only"
              onChange={(event) => void elegirFoto(event)}
              ref={entradaFoto}
              tabIndex={-1}
              type="file"
            />
            <div className={styles.fila}>
              <Button
                aria-describedby={formatosId}
                disabled={guardando}
                onClick={() => entradaFoto.current?.click()}
                variant="secondary"
              >
                {tieneFoto || foto.tipo === 'nueva' ? 'Cambiar fotografía' : 'Seleccionar fotografía'}
              </Button>
              {foto.tipo !== 'ninguno' ? (
                <Button disabled={guardando} onClick={() => setFoto(SIN_CAMBIO_FOTO)} variant="ghost">
                  {tieneFoto ? 'Recuperar la anterior' : 'Descartar selección'}
                </Button>
              ) : (
                tieneFoto && (
                  <Button disabled={guardando} onClick={() => setFoto({ tipo: 'quitar' })} variant="ghost">
                    Quitar fotografía
                  </Button>
                )
              )}
            </div>
            <p className={styles.ayuda} id={formatosId}>
              JPEG, PNG o WebP · máximo 5 MB
            </p>
            {foto.tipo === 'nueva' && (
              <p className={styles.archivo} title={foto.archivo}>
                {foto.archivo}
              </p>
            )}
            {foto.tipo === 'quitar' && (
              <p className={styles.ayuda}>Al guardar se mostrarán tus iniciales en lugar de la fotografía.</p>
            )}
            {foto.tipo === 'ninguno' && tieneFoto && fotoGuardada.isError && (
              <p className={styles.ayuda}>No se pudo cargar tu fotografía actual; se muestran tus iniciales.</p>
            )}
            {errorFoto && (
              <p className={styles.error} role="alert">
                {errorFoto}
              </p>
            )}
          </Card>

          <Card icon={<AwardIcon />} id="editar-accesorio" title="Accesorio del avatar">
            <SelectorAccesorio
              deshabilitado={guardando}
              fotoUrl={fotoUrl}
              nombre={nombre}
              onCambiar={setAccesorio}
              valor={accesorio}
            />
          </Card>

          <Card icon={<FlagIcon />} id="editar-banner" title="Banner del perfil">
            <SelectorBanner deshabilitado={guardando} onCambiar={setBanner} valor={banner} />
          </Card>

          {errorGuardar && (
            <Alert title={errorGuardar.titulo} variant="danger">
              {errorGuardar.detalle}
            </Alert>
          )}
          <div className={styles.acciones}>
            <Button disabled={guardando} onClick={() => void cancelar()} variant="secondary">
              Cancelar
            </Button>
            <Button disabled={!hayCambios} loading={guardando} type="submit">
              {guardando ? 'Guardando…' : 'Guardar cambios'}
            </Button>
          </div>
        </div>
      </form>

      <Modal onClose={() => setPorRecortar(null)} open={porRecortar !== null} title="Ajustar fotografía">
        {porRecortar && (
          <RecorteFotografia
            archivo={porRecortar}
            onCancelar={() => setPorRecortar(null)}
            onConfirmar={aplicarRecorte}
          />
        )}
      </Modal>
    </>
  )
}
