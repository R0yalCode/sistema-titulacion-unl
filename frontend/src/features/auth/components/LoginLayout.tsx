import type { ReactNode } from 'react'
import { LoginResources } from './LoginResources'
import styles from './LoginLayout.module.css'
import './montserrat.css'

type LoginLayoutProps = {
  title: string
  /** Contenido sobre el título de la tarjeta (p. ej. aviso de entorno). */
  notice?: ReactNode
  children: ReactNode
}

/**
 * Marco de `/login` (credenciales y pasos del segundo factor), fiel a la
 * pantalla de acceso del Servicio de Autenticación Centralizada (SAC) de la
 * UNL. Es solo presentación: SGT-SIAAF autentica localmente y no está
 * integrado con el SAC. Las demás pantallas públicas usan `AuthLayout`.
 */
export function LoginLayout({ title, notice, children }: LoginLayoutProps) {
  return (
    <div className={styles.page}>
      <header className={styles.banner}>
        <div className={styles.brand}>
          <img
            alt="Universidad Nacional de Loja"
            className={styles.logo}
            height="138"
            src="/assets/auth/logo-unl.png"
            width="415"
          />
          <span aria-hidden="true" className={styles.divider} />
          <p className={styles.service}>
            Servicio de
            <br />
            Autenticación Centralizada
          </p>
        </div>
        <p className={styles.module}>Módulo de Gestión de Trámites - SIAAF</p>
      </header>

      <main className={styles.main}>
        <section aria-labelledby="login-card-title" className={styles.card}>
          {notice}
          <h1 className={styles.title} id="login-card-title">
            {title}
          </h1>
          {children}
        </section>
      </main>

      <LoginResources />
    </div>
  )
}
