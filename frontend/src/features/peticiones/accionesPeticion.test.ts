import { describe, expect, it } from 'vitest'
import type { PeticionDetalle } from '@/api/endpoints/expedientes'
import { fixtureExpedienteDetalle } from '@/mocks/fixtures'
import {
  accionDeCarga,
  presentarEstadoPeticion,
  puedeSolicitarEmision,
} from './accionesPeticion'

describe('puedeSolicitarEmision', () => {
  it('solo el ESTUDIANTE, con expediente BORRADOR u OBSERVADA y petición PENDIENTE', () => {
    expect(puedeSolicitarEmision(['ESTUDIANTE'], 'BORRADOR', 'PENDIENTE')).toBe(true)
    expect(puedeSolicitarEmision(['ESTUDIANTE'], 'OBSERVADA', 'PENDIENTE')).toBe(true)
  })

  it('no se ofrece con otro estado de expediente o de petición', () => {
    expect(puedeSolicitarEmision(['ESTUDIANTE'], 'EN_VERIFICACION', 'PENDIENTE')).toBe(false)
    expect(puedeSolicitarEmision(['ESTUDIANTE'], 'BORRADOR', 'SOLICITADO')).toBe(false)
  })

  it('no se ofrece a roles que el RBAC real rechaza (403)', () => {
    for (const rol of ['SECRETARIA_CARRERA', 'SECRETARIO_ABOGADO', 'DECANO', 'ANALISTA_APOYO']) {
      expect(puedeSolicitarEmision([rol], 'BORRADOR', 'PENDIENTE')).toBe(false)
    }
  })
})

describe('accionDeCarga', () => {
  const peticion = (datos: Partial<PeticionDetalle> = {}): PeticionDetalle => ({
    ...fixtureExpedienteDetalle.peticiones[0]!,
    estado_peticion: 'SOLICITADO',
    documento: null,
    ...datos,
  })
  const observada = peticion({
    estado_peticion: 'OBSERVADO',
    observacion: { motivo: 'Ilegible', fecha: '2026-12-12T10:00:00Z', checklist_id: 'chk-1' },
  })

  it('en BORRADOR carga el estudiante, en los estados que admite el servicio', () => {
    for (const estado_peticion of ['PENDIENTE', 'SOLICITADO', 'CARGADO']) {
      expect(accionDeCarga(['ESTUDIANTE'], 'BORRADOR', peticion({ estado_peticion }))).toBe('cargar')
    }
    expect(accionDeCarga(['ESTUDIANTE'], 'BORRADOR', peticion({ estado_peticion: 'VERIFICADO' }))).toBeNull()
  })

  it('la Secretaría solo carga lo que tramita (DEC-02, Opción A)', () => {
    expect(accionDeCarga(['SECRETARIA_CARRERA'], 'BORRADOR', peticion())).toBe('cargar')
    expect(
      accionDeCarga(['SECRETARIA_CARRERA'], 'BORRADOR', peticion({ dependencia_emisora: 'DIRECTOR_CARRERA' })),
    ).toBeNull()
  })

  it('una petición observada se corrige, nunca se carga sin más', () => {
    expect(accionDeCarga(['ESTUDIANTE'], 'OBSERVADA', observada)).toBe('corregir')
    expect(accionDeCarga(['SECRETARIA_CARRERA'], 'OBSERVADA', observada)).toBe('corregir')
    expect(accionDeCarga(['ESTUDIANTE'], 'OBSERVADA', peticion({ estado_peticion: 'CARGADO' }))).toBeNull()
  })

  it('después del envío no se cambian documentos', () => {
    for (const estado of ['ENVIADA', 'EN_VERIFICACION', 'INFORME_EMITIDO', 'DECLARADA_APTA'] as const) {
      expect(accionDeCarga(['ESTUDIANTE'], estado, peticion({ estado_peticion: 'CARGADO' }))).toBeNull()
    }
  })

  it('el resto del personal no carga ni corrige', () => {
    for (const rol of ['SECRETARIO_ABOGADO', 'ANALISTA_APOYO', 'DIRECTOR_CARRERA', 'DECANO']) {
      expect(accionDeCarga([rol], 'BORRADOR', peticion())).toBeNull()
      expect(accionDeCarga([rol], 'OBSERVADA', observada)).toBeNull()
    }
  })
})

describe('presentarEstadoPeticion', () => {
  it('traduce los estados reales y no inventa estados desconocidos', () => {
    expect(presentarEstadoPeticion('SOLICITADO')).toEqual({ label: 'Solicitado', variant: 'info' })
    expect(presentarEstadoPeticion('OBSERVADO').variant).toBe('warning')
    expect(presentarEstadoPeticion('ESTADO_NUEVO')).toEqual({ label: 'ESTADO_NUEVO', variant: 'neutral' })
  })
})
