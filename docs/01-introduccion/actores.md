---
title: "Actores"
---

# Actores y roles

Los roles son los definidos en el código. No existen otros perfiles.

| Rol | Ámbito de datos | Responsabilidad en el trámite |
|---|---|---|
| **Estudiante** | Sus propios expedientes | Inicia la solicitud, solicita emisión de documentos, carga PDFs, subsana observaciones |
| **Secretaría de Carrera** | Su carrera | Tramita los certificados del Art. 235, carga sus PDF y sigue los expedientes de su carrera |
| **Secretario Abogado** | Su facultad | Inicia la verificación, evalúa el checklist, registra observaciones, emite el Informe de Aptitud (Providencia 590) |
| **Analista de Apoyo** | Su facultad (solo borrador) | Apoya la verificación del checklist |
| **Decano** | Su facultad | Registra la Declaratoria de Aptitud (Memorando 162) con su PDF firmado |
| **Director de Carrera** | Su carrera | Supervisa los procesos de titulación de su carrera (recibe copias de declaratorias) |
| **Administrador** | Global | Administración del sistema y soporte vía consola interna |

## Sistemas externos (simulados)

| Sistema | Papel | Implementación actual |
|---|---|---|
| SGA/SIAAF institucional | Récord y perfil académico | Simulados ([MockSGA](../academico/perfil-academico-mock-sga.md)) |
| FirmaEC | Firma electrónica del memorando | Simulado: el Decano carga el PDF ya firmado (DEC-04) |
| SAC/CAS | Identidad institucional | No integrado: el sistema usa cuentas propias ([propuesta](../autenticacion/arquitectura-cas.md)) |
