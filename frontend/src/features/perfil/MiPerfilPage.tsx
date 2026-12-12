import { useContext, useId, useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import type { AccesorioId } from '@/api/endpoints/perfil'
import { AuthContext } from '@/auth/AuthContext'
import { OPERATIONAL_ROLES } from '@/auth/roles'
import { ToastContext } from '@/components/feedback/ToastProvider'
import { nombreCorto } from '@/components/layout/nombreVisible'
import { useNombreVisible } from '@/components/layout/useNombreVisible'
import { SelectorAccesorio } from '@/components/perfil/SelectorAccesorio'
import { UserAvatar } from '@/components/perfil/UserAvatar'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { Modal } from '@/components/ui/Modal'
import { RecorteFotografia } from '@/components/ui/RecorteFotografia'
import { ShieldIcon, UserIcon } from '@/components/ui/icons'
import { useQuery } from '@tanstack/react-query'
import { getMiTramite, type MiTramite } from '@/api/endpoints/miTramite'
import type { ApiRequestError } from '@/api/errors'
import { MI_TRAMITE_QUERY_KEY } from '@/features/dashboard'
import { presentApiError } from '@/lib/apiErrorPresentation'
import { buscarAccesorio } from '@/lib/accesorios'
import { nombreRol } from '@/lib/estados'
import { ACCEPT_FOTO, validarFotografia } from '@/lib/fotoPerfil'
import {
  usePersonalizarPerfil,
  useFotoPerfil,
  usePerfil,
  useQuitarFotoPerfil,
  useSubirFotoPerfil,
} from './queries'
import styles from './MiPerfilPage.module.css'

/** 400: el mensaje exacto del servidor (p. ej. por qué se rechazó la foto). */
function mensajeError(error: ApiRequestError): string {
  return error.error.status === 400 ? error.error.message : presentApiError(error).description
}

export const AVISO_PERSONALIZACION_NO_DISPONIBLE =
  'La personalización de fotografía y accesorios estará disponible próximamente.'

/**
 * «Mi perfil» (P1) para todos los roles, en cuatro secciones: identidad
 * visual, datos de la cuenta (solo lectura), personalización y seguridad.
 *
 * Datos reales: `GET /api/v1/auth/perfil/`. Si el servidor responde 404 (aún
 * sin la personalización desplegada) se muestran los datos de la sesión
 * (y, para el estudiante, los de su trámite), el avatar con iniciales sin
 * accesorio, un aviso discreto y las acciones de guardar deshabilitadas: no
 * se simula ningún guardado. Otros errores (403, 500, red) se muestran.
 */
export default function MiPerfilPage() {
  const auth = useContext(AuthContext)
  const toast = useContext(ToastContext)
  const roles = auth?.user?.roles ?? []
  const esEstudiante =
    roles.includes('ESTUDIANTE') && !roles.some((rol) => OPERATIONAL_ROLES.includes(rol))
  const nombreVisible = useNombreVisible()

  const perfil = usePerfil()
  const datos = perfil.data
  const disponible = perfil.disponibilidad === 'disponible'
  const foto = useFotoPerfil(disponible ? datos : undefined)
  // Respaldo del estudiante cuando el perfil no está disponible.
  const miTramite = useQuery<MiTramite, ApiRequestError>({
    queryKey: MI_TRAMITE_QUERY_KEY,
    queryFn: getMiTramite,
    enabled:
      esEstudiante &&
      (perfil.disponibilidad === 'no_disponible' || perfil.disponibilidad === 'error'),
    retry: false,
  })
  const estudiante = miTramite.data?.estudiante

  const cambiarAccesorio = usePersonalizarPerfil()
  const subirFoto = useSubirFotoPerfil()
  const quitarFoto = useQuitarFotoPerfil()
  const { confirm, dialog } = useConfirm()

  // Accesorio en edición; `undefined` = el guardado. Vista previa inmediata.
  const [borrador, setBorrador] = useState<AccesorioId | null | undefined>(undefined)
  const accesorioGuardado = disponible ? (datos?.accesorio ?? null) : null
  const accesorioVisible = disponible
    ? borrador === undefined
      ? accesorioGuardado
      : borrador
    : null
  const hayCambiosAccesorio = disponible && borrador !== undefined && borrador !== accesorioGuardado

  const entradaFoto = useRef<HTMLInputElement>(null)
  const ayudaFotoId = useId()
  const [fotoElegida, setFotoElegida] = useState<File | null>(null)
  const [errorFoto, setErrorFoto] = useState<string | null>(null)
  const [progreso, setProgreso] = useState<number | null>(null)

  const nombre =
    (datos && (nombreCorto(datos.nombres, datos.apellidos) ?? datos.nombre_completo)) ||
    estudiante?.nombre_completo ||
    nombreVisible.nombre
  const correo = datos?.email ?? estudiante?.email ?? null
  const cedula = datos?.cedula ?? estudiante?.cedula ?? auth?.user?.cedula ?? null
  const rolesVisibles = (datos?.roles ?? roles).map(nombreRol)
  const nombreCompleto = datos?.nombre_completo ?? estudiante?.nombre_completo ?? null
  const tieneFoto = disponible && datos?.foto != null

  async function elegirFoto(event: ChangeEvent<HTMLInputElement>) {
    const archivo = event.target.files?.[0]
    event.target.value = ''
    if (!archivo) {
      return
    }
    const resultado = await validarFotografia(archivo)
    if (!resultado.valida) {
      setErrorFoto(resultado.mensaje)
      return
    }
    setErrorFoto(null)
    subirFoto.reset()
    setFotoElegida(archivo)
  }

  function cerrarRecorte() {
    if (subirFoto.isPending) {
      return
    }
    setFotoElegida(null)
    setProgreso(null)
    subirFoto.reset()
  }

  async function guardarFoto(recorte: File) {
    setProgreso(0)
    try {
      await subirFoto.mutateAsync({
        foto: recorte,
        onProgress: ({ percent }) => setProgreso(percent),
      })
      setFotoElegida(null)
      toast?.showToast('Fotografía de perfil actualizada.', 'success')
    } catch {
      // El mensaje real se muestra en el diálogo (subirFoto.error).
    } finally {
      setProgreso(null)
    }
  }

  async function quitar() {
    const confirmado = await confirm({
      title: '¿Quitar la fotografía de perfil?',
      description:
        'En su lugar se mostrarán tus iniciales. Podrás subir otra fotografía cuando quieras.',
      confirmLabel: 'Quitar fotografía',
      cancelLabel: 'Conservar',
      tone: 'danger',
    })
    if (!confirmado) {
      return
    }
    try {
      await quitarFoto.mutateAsync()
      toast?.showToast('Fotografía de perfil eliminada.', 'success')
    } catch {
      // quitarFoto.error se muestra en la sección.
    }
  }

  async function guardarAccesorio() {
    if (!hayCambiosAccesorio) {
      return
    }
    try {
      await cambiarAccesorio.mutateAsync({ accesorio: borrador ?? null })
      setBorrador(undefined)
      toast?.showToast('Accesorio guardado.', 'success')
    } catch {
      // cambiarAccesorio.error se muestra en la sección.
    }
  }

  const errorPerfil =
    perfil.disponibilidad === 'error' && perfil.error ? presentApiError(perfil.error) : null
  const nombreAccesorio = buscarAccesorio(accesorioVisible)?.nombre

  return (
    <div className={styles.page}>
      {dialog}
      <header>
        <h1 className={styles.title}>Mi perfil</h1>
        <p className={styles.subtitle}>
          Tu identidad en SGT-SIAAF, los datos de tu cuenta y su seguridad.
        </p>
      </header>

      {perfil.disponibilidad === 'no_disponible' && (
        <p className={styles.avisoDiscreto} role="status">
          {AVISO_PERSONALIZACION_NO_DISPONIBLE}
        </p>
      )}
      {errorPerfil && (
        <div className={styles.errorPerfil}>
          <Alert title={errorPerfil.title} variant="danger">
            {errorPerfil.description}
          </Alert>
          <Button onClick={() => void perfil.refetch()} size="sm" variant="secondary">
            Reintentar
          </Button>
        </div>
      )}

      <div className={styles.rejilla}>
        {/* A. Identidad visual */}
        <div className={styles.identidad}>
          <Card id="perfil-identidad" title="Identidad visual">
            <div className={styles.tarjetaIdentidad}>
              <div className={styles.escenario}>
                <UserAvatar
                  accesorio={accesorioVisible}
                  fotoUrl={tieneFoto ? (foto.data ?? null) : null}
                  nombre={nombre}
                  tamano="xl"
                />
              </div>
              <p className={styles.nombre}>{nombre}</p>
              <p className={styles.rol}>{rolesVisibles.join(' · ')}</p>
              {correo && <p className={styles.correo}>{correo}</p>}
              <p className={styles.previa} aria-live="polite">
                Vista previa del avatar
                {nombreAccesorio ? ` con accesorio ${nombreAccesorio}` : ' sin accesorio'}
                {hayCambiosAccesorio ? ' (sin guardar)' : ''}.
              </p>
            </div>

            <div className={styles.accionesFoto}>
              <input
                accept={ACCEPT_FOTO}
                aria-hidden="true"
                className="sr-only"
                onChange={(event) => void elegirFoto(event)}
                ref={entradaFoto}
                tabIndex={-1}
                type="file"
              />
              <Button
                aria-describedby={ayudaFotoId}
                disabled={!disponible || quitarFoto.isPending}
                onClick={() => entradaFoto.current?.click()}
                size="sm"
              >
                {tieneFoto ? 'Cambiar fotografía' : 'Seleccionar fotografía'}
              </Button>
              {tieneFoto && (
                <Button
                  loading={quitarFoto.isPending}
                  onClick={() => void quitar()}
                  size="sm"
                  variant="ghost"
                >
                  Quitar fotografía
                </Button>
              )}
            </div>
            <p className={styles.ayuda} id={ayudaFotoId}>
              JPEG, PNG o WebP de hasta 5 MB. La recortarás en un círculo antes de guardarla.
            </p>
            {errorFoto && (
              <p className={styles.error} role="alert">
                {errorFoto}
              </p>
            )}
            {quitarFoto.error && (
              <p className={styles.error} role="alert">
                {mensajeError(quitarFoto.error)}
              </p>
            )}
            {tieneFoto && foto.isError && (
              <p className={styles.ayuda}>
                No se pudo cargar tu fotografía; se muestran tus iniciales.
              </p>
            )}
          </Card>
        </div>

        <div className={styles.columna}>
          {/* B. Datos de la cuenta */}
          <Card icon={<UserIcon />} id="perfil-datos" title="Datos de la cuenta">
            <dl className={styles.fields}>
              <div>
                <dt>Nombre</dt>
                <dd>{nombreCompleto ?? 'No disponible'}</dd>
              </div>
              <div>
                <dt>Correo institucional</dt>
                <dd>{correo ?? 'No disponible'}</dd>
              </div>
              <div>
                <dt>Cédula</dt>
                <dd>{cedula ?? 'No disponible'}</dd>
              </div>
              <div>
                <dt>{rolesVisibles.length === 1 ? 'Rol' : 'Roles'}</dt>
                <dd>{rolesVisibles.join(', ')}</dd>
              </div>
            </dl>
            <p className={styles.nota}>
              Estos datos provienen del registro institucional y no se modifican desde aquí.
            </p>
          </Card>

          {/* C. Personalización */}
          <Card id="perfil-personalizacion" title="Personalización">
            <SelectorAccesorio
              deshabilitado={!disponible || cambiarAccesorio.isPending}
              fotoUrl={tieneFoto ? (foto.data ?? null) : null}
              nombre={nombre}
              onCambiar={(accesorio) => {
                cambiarAccesorio.reset()
                setBorrador(accesorio)
              }}
              valor={accesorioVisible}
            />
            {cambiarAccesorio.error && (
              <p className={styles.error} role="alert">
                {mensajeError(cambiarAccesorio.error)}
              </p>
            )}
            <div className={styles.accionesAccesorio}>
              <Button
                disabled={!hayCambiosAccesorio || cambiarAccesorio.isPending}
                onClick={() => setBorrador(undefined)}
                size="sm"
                variant="ghost"
              >
                Descartar
              </Button>
              <Button
                disabled={!hayCambiosAccesorio}
                loading={cambiarAccesorio.isPending}
                onClick={() => void guardarAccesorio()}
                size="sm"
              >
                Guardar accesorio
              </Button>
            </div>
          </Card>

          {/* D. Seguridad de la cuenta */}
          <Card icon={<ShieldIcon />} id="perfil-seguridad" title="Seguridad de la cuenta">
            <ul className={styles.links}>
              <li>
                <Link to="/recuperar-contrasena">Restablecer mi contraseña por correo</Link>
              </li>
              <li>
                <Link to="/restablecer-2fa">Perdí acceso a mi aplicación de autenticación</Link>
              </li>
            </ul>
          </Card>
        </div>
      </div>

      <Modal onClose={cerrarRecorte} open={fotoElegida !== null} title="Ajustar fotografía">
        {fotoElegida && (
          <div className={styles.dialogoFoto}>
            <RecorteFotografia
              archivo={fotoElegida}
              ocupado={subirFoto.isPending}
              onCancelar={cerrarRecorte}
              onConfirmar={(recorte) => void guardarFoto(recorte)}
            />
            {subirFoto.isPending && (
              <p aria-live="polite" className={styles.ayuda}>
                {progreso === null || progreso >= 100
                  ? 'Guardando fotografía…'
                  : `Subiendo fotografía… ${progreso} %`}
              </p>
            )}
            {subirFoto.error && (
              <Alert variant="danger">{mensajeError(subirFoto.error)}</Alert>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
