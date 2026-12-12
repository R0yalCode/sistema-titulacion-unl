import { useContext } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getMiTramite, type MiTramite } from '@/api/endpoints/miTramite'
import type { ApiRequestError } from '@/api/errors'
import { AuthContext } from '@/auth/AuthContext'
import { OPERATIONAL_ROLES } from '@/auth/roles'
import { nombreCorto } from '@/components/layout/nombreVisible'
import { useNombreVisible } from '@/components/layout/useNombreVisible'
import { CabeceraPerfil } from '@/components/perfil/CabeceraPerfil'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ChevronRightIcon, LockIcon, MailIcon, ShieldIcon, UserIcon } from '@/components/ui/icons'
import { MI_TRAMITE_QUERY_KEY } from '@/features/dashboard'
import { presentApiError } from '@/lib/apiErrorPresentation'
import { nombreRol } from '@/lib/estados'
import { AVISO_PERSONALIZACION_NO_DISPONIBLE } from './mensajes'
import { useFotoPerfil, usePerfil } from './queries'
import styles from './MiPerfilPage.module.css'

const SEGURIDAD = [
  {
    to: '/recuperar-contrasena',
    icono: <MailIcon />,
    titulo: 'Restablecer contraseña por correo',
    detalle: 'Recibirás un enlace en tu correo institucional.',
  },
  {
    to: '/restablecer-2fa',
    icono: <LockIcon />,
    titulo: 'Recuperar acceso a la aplicación de autenticación (2FA)',
    detalle: 'Si cambiaste o perdiste el dispositivo con tus códigos.',
  },
]

/**
 * «Mi perfil» para todos los roles (N5): vista informativa con la identidad,
 * los datos de la cuenta y su seguridad. La personalización vive en
 * `EditarPerfilPage`.
 *
 * Datos reales: `GET /api/v1/auth/perfil/`. Si el servidor responde 404 (aún
 * sin la personalización desplegada) se muestran los datos de la sesión (y,
 * para el estudiante, los de su trámite) y «Editar perfil» queda
 * deshabilitado. Otros errores (403, 500, red) se muestran con reintento.
 */
export default function MiPerfilPage() {
  const auth = useContext(AuthContext)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const roles = auth?.user?.roles ?? []
  const esEstudiante = roles.includes('ESTUDIANTE') && !roles.some((rol) => OPERATIONAL_ROLES.includes(rol))
  const nombreVisible = useNombreVisible()

  const perfil = usePerfil()
  const datos = perfil.data
  const foto = useFotoPerfil(datos)
  // Respaldo del estudiante cuando el perfil no está disponible.
  const miTramite = useQuery<MiTramite, ApiRequestError>({
    queryKey: MI_TRAMITE_QUERY_KEY,
    queryFn: getMiTramite,
    enabled: esEstudiante && (perfil.disponibilidad === 'no_disponible' || perfil.disponibilidad === 'error'),
    retry: false,
  })
  const estudiante = miTramite.data?.estudiante

  const nombreCompleto = datos?.nombre_completo ?? estudiante?.nombre_completo ?? null
  const nombre =
    (datos && (nombreCorto(datos.nombres, datos.apellidos) ?? datos.nombre_completo)) ||
    estudiante?.nombre_completo ||
    nombreVisible.nombre
  const correo = datos?.email ?? estudiante?.email ?? null
  const cedula = datos?.cedula ?? estudiante?.cedula ?? auth?.user?.cedula ?? null
  const rolesVisibles = (datos?.roles ?? roles).map(nombreRol)
  const errorPerfil = perfil.disponibilidad === 'error' && perfil.error ? presentApiError(perfil.error) : null

  const campos = [
    { etiqueta: 'Nombre completo', valor: nombreCompleto },
    { etiqueta: 'Correo institucional', valor: correo },
    { etiqueta: 'Cédula', valor: cedula },
    { etiqueta: rolesVisibles.length === 1 ? 'Rol' : 'Roles', valor: rolesVisibles.join(', ') },
  ]

  return (
    <div className={styles.page}>
      <header>
        <h1 className={styles.title}>Mi perfil</h1>
        <p className={styles.subtitle}>Tus datos institucionales y la seguridad de tu cuenta.</p>
      </header>

      {perfil.disponibilidad === 'no_disponible' && (
        <Alert variant="info">{AVISO_PERSONALIZACION_NO_DISPONIBLE}</Alert>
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

      <CabeceraPerfil
        accesorio={datos?.accesorio}
        accion={
          <Button disabled={!datos} onClick={() => void navigate(`${pathname.replace(/\/$/, '')}/editar`)}>
            Editar perfil
          </Button>
        }
        banner={datos?.banner}
        correo={correo}
        fotoUrl={datos?.foto ? (foto.data ?? null) : null}
        nombre={nombre}
        nombreCompleto={nombreCompleto}
        rol={rolesVisibles.join(' · ')}
      />

      <div className={styles.rejilla}>
        <Card icon={<UserIcon />} id="perfil-datos" title="Datos de la cuenta">
          <dl className={styles.campos}>
            {campos.map(({ etiqueta, valor }) => (
              <div key={etiqueta}>
                <dt>{etiqueta}</dt>
                <dd>{valor || 'No disponible'}</dd>
              </div>
            ))}
          </dl>
          <p className={styles.nota}>Provienen del registro institucional y no se modifican desde aquí.</p>
        </Card>

        <Card icon={<ShieldIcon />} id="perfil-seguridad" title="Seguridad de la cuenta">
          <ul className={styles.opciones}>
            {SEGURIDAD.map(({ to, icono, titulo, detalle }) => (
              <li key={to}>
                <Link className={styles.opcion} to={to}>
                  <span aria-hidden="true" className={styles.opcionIcono}>
                    {icono}
                  </span>
                  <span className={styles.opcionTexto}>
                    <span className={styles.opcionTitulo}>{titulo}</span>
                    <span className={styles.opcionDetalle}>{detalle}</span>
                  </span>
                  <ChevronRightIcon size={18} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
