---
title: "Resultados de validación"
---

# Resultados de validación

Última ejecución completa: **28 de diciembre de 2026**, en local.

| Comprobación | Resultado |
|---|---|
| Backend, SQLite (`src/apps src/core tests`) | 1455 correctas, 26 omitidas |
| Backend, PostgreSQL 16 (`tests`) | 51 correctas |
| Migraciones pendientes | Ninguna |
| Contrato OpenAPI | Idéntico al generado desde el código |
| Bandit | Sin hallazgos |
| Frontend: lint y tipos | Sin errores |
| Frontend: pruebas | 902 correctas en 118 archivos |
| Frontend: compilación | Correcta |

Las 26 pruebas omitidas exigen PostgreSQL y se ejecutan en la segunda fila.

Para repetirlas, consulte las [pruebas del README](https://github.com/R0yalCode/sistema-titulacion-unl/blob/develop/README.md#pruebas) y la [guía de integración](https://github.com/R0yalCode/sistema-titulacion-unl/blob/develop/backend/tests/integration/README.md).
