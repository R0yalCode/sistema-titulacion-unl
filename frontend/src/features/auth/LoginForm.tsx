import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { FloatingField } from './components/FloatingField'
import { LockOpenIcon, ShieldKeyIcon, VisibilityIcon, VisibilityOffIcon } from './components/LoginIcons'
import styles from './LoginForm.module.css'
import {
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_REQUIRED_MESSAGE,
  USERNAME_REQUIRED_MESSAGE,
  normalizeInstitutionalEmail,
  validateInstitutionalUsername,
  validateRequiredPassword,
} from './validation'

const USERNAME_FIELD_ID = 'login-username'
const PASSWORD_FIELD_ID = 'login-password'

export type LoginFormValues = {
  /** Correo institucional normalizado (@unl.edu.ec). */
  email: string
  password: string
}

export type LoginFormProps = {
  submitting: boolean
  serverError: string | null
  onSubmit: (values: LoginFormValues) => Promise<boolean>
}

type FieldErrors = {
  username?: string
  password?: string
}

/**
 * Formulario de acceso con la estructura del SAC: el campo se llama «Nombre
 * de usuario» pero recibe el correo institucional. Bajo cada campo vacío se
 * indica desde el inicio que es obligatorio; el campo solo se marca como
 * inválido, y el mensaje se anuncia, después de intentar ingresar.
 */
export function LoginForm({ submitting, serverError, onSubmit }: LoginFormProps) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [attempted, setAttempted] = useState(false)
  const [passwordVisible, setPasswordVisible] = useState(false)

  function changeUsername(value: string) {
    setUsername(value)
    if (attempted) {
      setFieldErrors((current) => ({ ...current, username: validateInstitutionalUsername(value) }))
    }
  }

  function changePassword(value: string) {
    setPassword(value)
    if (attempted) {
      setFieldErrors((current) => ({ ...current, password: validateRequiredPassword(value) }))
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) {
      return
    }

    setAttempted(true)
    const errors: FieldErrors = {
      username: validateInstitutionalUsername(username),
      password: validateRequiredPassword(password),
    }
    setFieldErrors(errors)

    if (errors.username) {
      document.getElementById(USERNAME_FIELD_ID)?.focus()
      return
    }
    if (errors.password) {
      document.getElementById(PASSWORD_FIELD_ID)?.focus()
      return
    }

    const ok = await onSubmit({ email: normalizeInstitutionalEmail(username), password })
    if (!ok) {
      setPassword('')
      document.getElementById(PASSWORD_FIELD_ID)?.focus()
    }
  }

  return (
    <form className={styles.form} noValidate onSubmit={handleSubmit}>
      <FloatingField
        autoCapitalize="none"
        autoComplete="username"
        autoCorrect="off"
        disabled={submitting}
        id={USERNAME_FIELD_ID}
        inputMode="email"
        invalid={Boolean(fieldErrors.username)}
        label="Nombre de usuario"
        maxLength={EMAIL_MAX_LENGTH}
        message={fieldErrors.username ?? (username ? undefined : USERNAME_REQUIRED_MESSAGE)}
        name="username"
        required
        spellCheck={false}
        type="email"
        value={username}
        onChange={(event) => changeUsername(event.target.value)}
      />

      <FloatingField
        autoComplete="current-password"
        disabled={submitting}
        id={PASSWORD_FIELD_ID}
        invalid={Boolean(fieldErrors.password)}
        label="Contraseña"
        maxLength={PASSWORD_MAX_LENGTH}
        message={fieldErrors.password ?? (password ? undefined : PASSWORD_REQUIRED_MESSAGE)}
        name="password"
        required
        trailing={
          <button
            aria-label={passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-pressed={passwordVisible}
            className={styles.toggle}
            disabled={submitting}
            type="button"
            onClick={() => setPasswordVisible((current) => !current)}
          >
            {passwordVisible ? <VisibilityIcon /> : <VisibilityOffIcon />}
          </button>
        }
        type={passwordVisible ? 'text' : 'password'}
        value={password}
        onChange={(event) => changePassword(event.target.value)}
      />

      {/* Opción del SAC sin efecto aquí: SGT-SIAAF no abre sesión en otros
          sitios y el backend no recibe este valor. */}
      <label className={styles.warn}>
        <input disabled={submitting} type="checkbox" />
        Avisarme antes de abrir sesión en otros sitios.
      </label>

      {serverError && (
        <div className={styles.serverError}>
          <Alert variant="danger">{serverError}</Alert>
        </div>
      )}

      <Button className={styles.submit} disabled={submitting} loading={submitting} size="lg" type="submit">
        Iniciar sesión
      </Button>

      <div className={styles.links}>
        <p>
          <Link to="/recuperar-contrasena">
            <LockOpenIcon />
            Restablecer contraseña
          </Link>
        </p>
        <p>
          <Link to="/restablecer-2fa">
            <ShieldKeyIcon />
            Restablecer doble factor de autenticación (2FA)
          </Link>
        </p>
      </div>
    </form>
  )
}
