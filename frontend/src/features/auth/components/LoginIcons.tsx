/**
 * Iconos rellenos del inicio de sesión, con la forma de los que usa el SAC.
 * Son decorativos (`aria-hidden`): el texto o el `aria-label` del control da
 * el significado.
 */
type LoginIconProps = { className?: string }

const COMUNES = { 'aria-hidden': true, focusable: false, viewBox: '0 0 24 24' } as const

export function LockOpenIcon({ className }: LoginIconProps) {
  return (
    <svg {...COMUNES} className={className} fill="currentColor">
      <path
        clipRule="evenodd"
        d="M6 8.5h12a2 2 0 0 1 2 2V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9.5a2 2 0 0 1 2-2Zm6 4.7a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"
        fillRule="evenodd"
      />
      <path d="M16 9V6.5a4 4 0 0 0-7.9-.9" fill="none" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  )
}

export function ShieldKeyIcon({ className }: LoginIconProps) {
  return (
    <svg {...COMUNES} className={className} fill="currentColor">
      <path d="M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4Z" />
      <g fill="none" stroke="#fff" strokeWidth="2">
        <circle cx="12" cy="8.5" r="2" />
        <path d="M12 10.5V18M12 13.5h2.5M12 16.5h2.5" />
      </g>
    </svg>
  )
}

export function VisibilityIcon({ className }: LoginIconProps) {
  return (
    <svg {...COMUNES} className={className} fill="currentColor">
      <path
        clipRule="evenodd"
        d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5ZM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z"
        fillRule="evenodd"
      />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export function VisibilityOffIcon({ className }: LoginIconProps) {
  return (
    <svg {...COMUNES} className={className} fill="currentColor">
      <path
        clipRule="evenodd"
        d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5ZM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z"
        fillRule="evenodd"
      />
      <circle cx="12" cy="12" r="3" />
      <path d="m4.5 1.5 18 18" stroke="#fff" strokeWidth="2.4" />
      <path d="m2.5 3 18.5 18.5" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  )
}

export function PdfIcon({ className }: LoginIconProps) {
  return (
    <svg {...COMUNES} className={className}>
      <rect fill="#d9534f" height="24" rx="3" width="24" />
      <path
        d="M4.5 16V8.5h1.8a2 2 0 0 1 0 4H4.5M10.5 8.5V15H12a2.2 2.2 0 0 0 2.2-2.2v-2.1A2.2 2.2 0 0 0 12 8.5ZM17.2 16V8.5h3M17.2 12.2h2.5"
        fill="none"
        stroke="#fff"
        strokeWidth="1.7"
      />
    </svg>
  )
}

export function ChainIcon({ className }: LoginIconProps) {
  return (
    <svg {...COMUNES} className={className} fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.4">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  )
}
