---
title: "C4 — Nivel 4: Código"
---

# C4 Nivel 4 — Estructuras de código representativas

Se documentan solo las estructuras que aportan valor de comprensión (no todas las clases).

## 1. Máquina de estados del expediente

```python
# apps/expedientes/adapters/models.py
ESTADOS_CHOICES = (
    ("BORRADOR", "Borrador"),
    ("ENVIADA", "Enviada"),
    ("EN_VERIFICACION", "En verificación"),
    ("OBSERVADA", "Observada"),
    ("INFORME_EMITIDO", "Informe emitido"),
    ("DECLARADA_APTA", "Declarada apta"),
    ("CANCELADA", "Cancelada"),
)
```

Transiciones permitidas (`apps/expedientes/services/transiciones.py`). El estado `CANCELADA` existe, pero ningún flujo lo produce:

```mermaid
stateDiagram-v2
    [*] --> BORRADOR
    BORRADOR --> ENVIADA: enviar (requisitos en firme)
    ENVIADA --> EN_VERIFICACION: iniciar verificación
    EN_VERIFICACION --> OBSERVADA: observar (pausa plazo)
    OBSERVADA --> EN_VERIFICACION: subsanar (reanuda plazo)
    EN_VERIFICACION --> INFORME_EMITIDO: emitir informe (checklist 100%)
    INFORME_EMITIDO --> DECLARADA_APTA: declarar aptitud
    DECLARADA_APTA --> [*]
```

## 2. Contrato del puerto SGA (dominio puro)

```python
# core/ports/__init__.py — resumen
@dataclass(frozen=True)
class AsignaturaRecord: ...      # código, nombre, créditos, calificación, estado
@dataclass(frozen=True)
class RecordAcademicoSGA: ...    # cédula, asignaturas, promedio_final (inmutable, RN-005)

class ISGALegacyPort(ABC):
    def obtener_record_academico(self, cedula: str) -> RecordAcademicoSGA: ...
```

El único adaptador del récord es simulado: lee datos de ejemplo y no abre conexiones externas.

## 3. Matriz RBAC (mundo cerrado)

```python
# apps/authentication/adapters/permissions.py (extracto)
RBAC_MATRIX = {
    "expedientes": {
        "POST": {"ESTUDIANTE": {ALLOW}, "ADMINISTRADOR": {ALLOW}, ...},
        "GET":  {"ESTUDIANTE": {SCOPE_OWN}, "SECRETARIA_CARRERA": {SCOPE_CARRERA}, ...},
    },
    "checklist": {...},
    ...
}
# Celda vacía ⇒ DENY. HasRolePermission deniega si la vista no declara recurso.
```

## 4. Calculadora de plazos (dominio puro)

```python
# apps/expedientes/domain/plazo_calculator.py — API pública
class PlazoLaboralCalculator:
    def calcular_fecha_limite(inicio, dias=8) -> date      # cuenta desde el día hábil siguiente
    def pausar_reloj(hasta) -> None                        # idempotente
    def reanudar_reloj(hoy) -> None                        # extiende la fecha límite por días de pausa
```

No importa Django; tiene pruebas unitarias propias (feriados, fines de semana, acumulación).
