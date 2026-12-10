# design.md — Design System de SGT-SIAAF

> **Proyecto:** SGT-SIAAF, Sistema de Gestión de Titulación de la Universidad Nacional de Loja (UNL).
> **Asignatura:** Desarrollo Basado en Plataformas, APE 07 «Design System, prototipado y estructura arquitectónica frontend».
> **Base verificada:** rama `develop`, commit `c56e0a8` (2026-12-09). Frontend React 19 + TypeScript + Vite en `frontend/`.
> **Naturaleza del documento:** artefacto complementario del desarrollo guiado por especificaciones (SDD). No es un archivo nativo de GitHub Spec Kit; reúne en un solo lugar los acuerdos de diseño que hoy están repartidos entre el código y varios documentos.

## 0. Propósito, alcance y convenciones

### 0.1 Propósito

Este documento es la referencia común del equipo para diseñar, implementar y revisar interfaces de SGT-SIAAF. Recoge los acuerdos de los cuatro temas de la ACD 7:

1. Diseño centrado en el usuario (§1).
2. Tendencias modernas de diseño y componentes (§2).
3. Diseño responsivo, accesibilidad y calidad (§3).
4. Arquitectura frontend, Design Systems y `design.md` (§4).

### 0.2 Alcance

- Cubre el frontend web de titulación: portal del estudiante, portales de los roles operativos, autenticación y páginas de error.
- No define reglas de negocio ni permisos. La autorización efectiva y la validación definitiva pertenecen al backend Django REST Framework; la interfaz solo las refleja (ver §4.5).
- No sustituye a los documentos de detalle: los enlaza.

### 0.3 Fuentes de verdad

| Tema | Fuente única | Este documento |
|---|---|---|
| Valores de color, tipografía, espaciado, radios, sombras, capas | `frontend/src/styles/tokens.css` | Resume los tokens y su uso |
| Catálogo detallado, contraste medido, variantes visuales | `docs/frontend/DESIGN_SYSTEM.md` | Lo resume y lo enlaza |
| Especificaciones de interfaz por vista | `diseno-ui/ui/titulacion-v2/especificaciones/01…08` | Las referencia |
| Estados reales de expediente, petición y checklist | `frontend/src/lib/estados.ts` | Usa sus etiquetas |
| Rutas | `frontend/src/app/router.tsx` | Las enumera |
| Contrato API | `backend/src/config/urls.py`, `openapi.yaml` | Enlaza la trazabilidad |

Si este documento y el código no coinciden, **manda el código** y se corrige este documento.

### 0.4 Estado de cada acuerdo

Cada acuerdo lleva una de estas marcas:

| Marca | Significado |
|---|---|
| **[Vigente]** | Acuerdo ya implementado y comprobable en el código o en las pruebas de `develop`. |
| **[Propuesto APE 07]** | Acuerdo nuevo formulado durante el APE 07. Todavía no está aplicado en todo el código o requiere decisión del equipo. |

No se presentan como vigentes decisiones que no se hayan comprobado.

### 0.5 Mantenimiento

- Toda pantalla o componente nuevo debe respetar los acuerdos **[Vigente]**.
- Un cambio de token se hace en `tokens.css` y, si altera un acuerdo, se refleja aquí en el mismo cambio.
- Un acuerdo **[Propuesto APE 07]** pasa a **[Vigente]** cuando se implementa y se verifica con pruebas.

## Índice

1. [Diseño centrado en el usuario](#1-diseño-centrado-en-el-usuario)
2. [Tendencias modernas de diseño y componentes](#2-tendencias-modernas-de-diseño-y-componentes)
3. [Diseño responsivo, accesibilidad y calidad](#3-diseño-responsivo-accesibilidad-y-calidad)
4. [Arquitectura frontend, Design Systems y design.md](#4-arquitectura-frontend-design-systems-y-designmd)
5. [Artefactos del APE 07](#5-artefactos-del-ape-07)
6. [Referencias](#6-referencias)

## 5. Artefactos del APE 07

| Artefacto | Ubicación |
|---|---|
| User flow de la carga de documentos | `docs/ape-07/user-flow/` |
| Prototipo de dos estados conectados (escritorio y móvil) | `docs/ape-07/prototipo/` |
| Revisión básica de accesibilidad | `docs/ape-07/accesibilidad.md` |
| Matriz de trazabilidad | `docs/ape-07/trazabilidad.md` |
| Evidencias de ejecución (capturas reales) | `docs/ape-07/evidencias/` |

## 6. Referencias

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*. https://www.w3.org/TR/WCAG22/
- ISO 9241-210:2019, *Ergonomics of human-system interaction — Human-centred design for interactive systems*.
- Google, *Material Design 3*. https://m3.material.io/
- Mozilla, *MDN Web Docs*. https://developer.mozilla.org/
- React, documentación oficial. https://react.dev/
