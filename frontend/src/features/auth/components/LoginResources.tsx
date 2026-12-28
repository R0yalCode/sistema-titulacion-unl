import styles from './LoginResources.module.css'
import { ChainIcon, PdfIcon } from './LoginIcons'

const MANUAL_URL = 'https://drive.google.com/file/d/1g2aVX_s-72jx4FFuqFxOJ224w5rWz5Ua/view?usp=sharing'
const SAC_URL = 'https://sac.unl.edu.ec/'
const APEREO_CAS_URL = 'https://github.com/apereo/cas'

const NUEVA_PESTANA = { target: '_blank', rel: 'noopener noreferrer' } as const

/** Enlaces de ayuda y atribución bajo la tarjeta de inicio de sesión. */
export function LoginResources() {
  return (
    <>
      <section aria-labelledby="login-resources-title" className={styles.resources}>
        <h2 className={styles.title} id="login-resources-title">
          Recursos de Apoyo
        </h2>
        <ul className={styles.list}>
          <li>
            <a className={styles.link} href={MANUAL_URL} {...NUEVA_PESTANA}>
              <PdfIcon className={styles.icon} />
              <ChainIcon className={styles.icon} />
              <span>
                Manual de Usuario - Servicio de Autenticación Centralizada (SAC)
                <span className={styles.srOnly}> (PDF, se abre en una pestaña nueva)</span>
              </span>
            </a>
          </li>
          <li>
            <a className={styles.link} href={SAC_URL} {...NUEVA_PESTANA}>
              <ChainIcon className={styles.icon} />
              <span>
                Ir al Servicio de Autenticación Centralizada (SAC)
                <span className={styles.srOnly}> (se abre en una pestaña nueva)</span>
              </span>
            </a>
          </li>
        </ul>
      </section>

      {/* Atribución al software Apereo CAS, que usa el SAC de la UNL. SGT-SIAAF
          autentica localmente: no lo desarrolló Apereo ni ejecuta CAS. */}
      <footer className={styles.attribution}>
        <p>Copyright © 2005–2025 Apereo, Inc. Se reservan todos los derechos.</p>
        <p>
          Desarrollado por{' '}
          <a href={APEREO_CAS_URL} {...NUEVA_PESTANA}>
            Apereo CAS
          </a>{' '}
          <span className={styles.version}>7.2.4 27/6/25, 9:10</span>
        </p>
      </footer>
    </>
  )
}
