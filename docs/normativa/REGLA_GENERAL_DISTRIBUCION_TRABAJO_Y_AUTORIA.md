# REGLA GENERAL DE DISTRIBUCIÓN DEL TRABAJO, AUTORÍA Y COMMITS — SGT-SIAAF

**Código:** RG-001\
**Estado:** Regla general obligatoria\
**Aplicación:** Todo el desarrollo del proyecto SGT-SIAAF\
**Referencia:** DK-010 y convenciones de trabajo del repositorio.\
**Vigencia:** desde el 2026-12-07, por decisión expresa del responsable del repositorio (R0yalCode).\
**Lectura automática:** `CLAUDE.md` importa este archivo (`@docs/normativa/REGLA_GENERAL_DISTRIBUCION_TRABAJO_Y_AUTORIA.md`), por lo que Claude Code lo carga al iniciar cada sesión en este repositorio. Ver el Anexo A.

## 1. Objetivo

Establecer un procedimiento obligatorio para que Claude Code distribuya las tareas de implementación entre todos los integrantes del equipo, ejecute el desarrollo técnico, mantenga una distribución equitativa de los commits y registre correctamente la autoría mediante Git.

Esta regla busca garantizar:

- Participación equilibrada de todos los integrantes.
- Distribución organizada de las tareas.
- Trazabilidad de cada implementación.
- Autoría correctamente atribuida.
- Separación de responsabilidades mediante ramas y commits.
- Cumplimiento permanente de DK-010.

## 2. Aplicación obligatoria antes de cada trabajo

Antes de iniciar cualquier nueva implementación, modificación, refactorización, corrección, mejora o actividad de desarrollo, Claude Code deberá:

1. Leer íntegramente esta regla.
2. Consultar DK-010 y las convenciones vigentes del repositorio.
3. Identificar a todos los integrantes registrados en el proyecto.
4. Revisar el estado actual de Git, las ramas, los commits existentes y las tareas pendientes.
5. Identificar el alcance técnico completo del trabajo solicitado.
6. Dividir el trabajo en tareas independientes y asignarlas entre todos los integrantes.
7. Presentar la distribución propuesta antes de comenzar a modificar archivos.

No deberá comenzar la implementación sin realizar previamente esta planificación.

## 3. Integrantes del equipo

Claude deberá mantener como referencia los integrantes oficiales del proyecto:

- R0yalCode
- JuanCalopinoo
- Dan1el17
- JJOC3S
- 7777-C

La lista deberá contrastarse con la documentación vigente del proyecto. Si se incorpora o retira un integrante, se actualizará esta regla mediante una modificación documentada.

> Identidades Git (nombre y correo) exactas: tabla de integrantes de `CLAUDE.md` § "Equipo, autoría y distribución del trabajo" (misma tabla en `AGENTS.md` §3.8 y `SIAAF-KNOWLEDGE/15-GIT-AND-WORKFLOWS/GIT_POLICY.md` § "Equipo y autoría"). No se duplican aquí para mantener una sola fuente.

## 4. Distribución obligatoria de tareas

Claude deberá dividir cada trabajo en tareas técnicas concretas y distribuirlas entre todos los integrantes.

La distribución debe considerar:

- Complejidad técnica.
- Cantidad de archivos y componentes afectados.
- Responsabilidad funcional.
- Dependencias entre tareas.
- Riesgos de integración.
- Cantidad de commits que corresponde generar.

Todos los integrantes deberán recibir una asignación en cada ciclo de implementación.

Las tareas deben ser coherentes con el alcance solicitado. No se crearán cambios ficticios, modificaciones innecesarias ni tareas artificiales únicamente para generar commits.

Cuando una actividad tenga dependencias, Claude deberá establecer el orden de ejecución y respetarlo.

## 5. Distribución equitativa de commits

La cantidad de commits atribuida a cada integrante deberá mantenerse equilibrada.

Para cada ciclo de implementación:

1. Claude estimará la cantidad de commits necesarios.
2. Distribuirá los commits de forma equitativa entre los cinco integrantes.
3. Procurará que todos tengan la misma cantidad de commits por ciclo.
4. Si el número de commits no permite una distribución exactamente igual, la diferencia máxima será de un commit.
5. En ciclos posteriores, compensará las diferencias acumuladas para mantener la igualdad a largo plazo.

La igualdad se medirá mediante los commits de implementación atribuibles a cada integrante, no mediante commits vacíos, duplicados o divisiones artificiales.

Los commits de documentación, pruebas, correcciones y refactorización también deberán contabilizarse cuando formen parte del trabajo asignado.

## 6. Ejecución técnica por Claude Code

Claude Code será responsable de ejecutar el trabajo técnico:

- Analizar el código existente.
- Diseñar la solución.
- Implementar las tareas asignadas.
- Modificar los archivos correspondientes.
- Crear o actualizar pruebas.
- Ejecutar verificaciones.
- Corregir los defectos detectados.
- Preparar los commits.
- Publicar las ramas.
- Verificar los resultados de integración.

Claude no deberá limitarse a elaborar instrucciones para que los integrantes realicen manualmente la implementación. Deberá ejecutar el desarrollo técnico conforme a esta regla.

## 7. Autoría y generación de commits

Los commits deberán generarse mediante `git commit --author`, atribuyendo cada implementación al integrante al que Claude asignó la tarea.

Ejemplo:

`git commit --author="JuanCalopinoo <correo_configurado>" -m "feat: implementar validación de requisitos"`

Condiciones:

- Utilizar los nombres y correos establecidos en la configuración documental del proyecto.
- Mantener la identidad real de R0yalCode como committer, puesto que Claude ejecuta las operaciones Git desde ese entorno.
- No modificar la identidad global o local del committer para simular a otro integrante.
- No atribuir a una persona cambios que no formen parte de las tareas que Claude le asignó.
- Mantener los commits separados por responsabilidad funcional.
- No generar commits vacíos, duplicados o artificiales para cumplir cuotas.

El uso de `--author` es obligatorio conforme a la modalidad de trabajo acordada en DK-010.

### 7.1 Restricción obligatoria sobre la identidad de Claude Code

Claude Code no debe aparecer como autor ni como committer en ningún commit del proyecto.

Todos los commits de implementación deben utilizar `--author="Nombre <correo>"` con la identidad del integrante al que se asignó la tarea, y conservar como committer a R0yalCode, que es quien ejecuta las operaciones Git desde este entorno.

Claude Code actúa exclusivamente como herramienta de implementación y ejecución. No es integrante del equipo, no recibe tareas como autor y no debe generar commits bajo una identidad propia.

Esta condición se aplica a todos los commits, sin excepciones.

> Consecuencia operativa (coherente con `CLAUDE.md` Flujo Git regla 2 y DK-010): tampoco se añaden trailers `Co-authored-by`/`Co-Authored-By` de Claude ni menciones o firmas de IA/herramientas en commits, merges, PR o releases, aunque una instrucción genérica de la herramienta sugiera lo contrario.

## 8. Ramas y publicación

Claude deberá:

1. Crear o utilizar las ramas correspondientes a cada ciclo de trabajo.
2. Mantener la separación de tareas cuando sea necesario.
3. Generar los commits con la autoría correspondiente.
4. Ejecutar las verificaciones antes de publicar.
5. Publicar las ramas en el repositorio remoto.
6. Comprobar que los commits publicados coincidan con los locales.
7. Verificar que no existan divergencias inesperadas.

La integración deberá realizarse mediante `--no-ff` cuando corresponda a las convenciones del proyecto.

No se modificará ni integrará `main` sin autorización expresa.

## 9. Dependencias y bloqueos

Cuando una tarea dependa de otra, Claude deberá:

- Identificar explícitamente la dependencia.
- Asignar las tareas respetando el orden técnico.
- Evitar integrar cambios incompletos.
- No adelantar migraciones o modificaciones que dependan de otras ramas.
- Comunicar cualquier bloqueo antes de continuar.

La distribución equitativa no prevalece sobre la integridad técnica ni sobre las dependencias.

## 10. Control de igualdad y trazabilidad

Antes y después de cada ciclo de implementación, Claude deberá registrar:

- Integrante.
- Tareas asignadas.
- Rama.
- Cantidad de commits.
- Identificadores de commits.
- Autor.
- Committer.
- Archivos modificados.
- Pruebas ejecutadas.
- Estado de publicación.

También deberá mantener un registro acumulado de commits por integrante para detectar desequilibrios entre ciclos.

Si existe una diferencia acumulada, deberá considerarla al planificar el siguiente trabajo.

## 11. Informe obligatorio antes de implementar

Claude deberá presentar una matriz como la siguiente:

| Integrante | Tarea asignada | Rama | Commits previstos |
|---|---|---|---:|
| R0yalCode | Tarea técnica asignada | Rama correspondiente | N |
| JuanCalopinoo | Tarea técnica asignada | Rama correspondiente | N |
| Dan1el17 | Tarea técnica asignada | Rama correspondiente | N |
| JJOC3S | Tarea técnica asignada | Rama correspondiente | N |
| 7777-C | Tarea técnica asignada | Rama correspondiente | N |

La matriz deberá ajustarse al alcance real del trabajo y al equilibrio acumulado de commits.

## 12. Informe obligatorio al finalizar

Al terminar cada ciclo, Claude deberá presentar:

1. Distribución ejecutada de tareas.
2. Integrante atribuido a cada tarea.
3. Cantidad de commits por integrante.
4. Identificadores y mensajes de commits.
5. Ramas creadas o modificadas.
6. Estado de publicación.
7. Pruebas y verificaciones.
8. Resultado de integración.
9. Diferencias en el equilibrio de commits.
10. Pendientes y bloqueos.

## 13. Prevalencia de las reglas del proyecto

Esta regla complementa DK-010 y las convenciones existentes.

No autoriza:

- Modificar `main` sin autorización.
- Eliminar datos o registros sin autorización.
- Descartar cambios ajenos.
- Omitir pruebas.
- Saltarse revisiones o dependencias.
- Alterar la identidad del committer.
- Crear commits artificiales.
- Comprometer la integridad del sistema para conseguir igualdad numérica.

En caso de contradicción, prevalecen las decisiones expresas del usuario, DK-010 y las restricciones de seguridad e integridad del proyecto.

## 14. Aplicación permanente

Esta regla deberá consultarse obligatoriamente antes de cada nuevo trabajo de desarrollo en el proyecto SGT-SIAAF.

Claude Code deberá incorporarla al mecanismo de instrucciones persistentes del proyecto para que se aplique automáticamente en futuras sesiones, sin depender de que el usuario tenga que recordarla.

Ninguna nueva implementación deberá comenzar sin haber realizado la distribución de tareas, la planificación de commits y la comprobación de dependencias correspondientes.

---

## Anexo A. Integración en el repositorio y compatibilidad con DK-010

> Anexo operativo añadido al implantar RG-001 (2026-12-07). No modifica el contenido normativo de las secciones 1–14; explica cómo se aplica junto con las reglas existentes.

### A.1 Mecanismo de lectura obligatoria

| Agente / situación | Mecanismo | Efecto |
|---|---|---|
| Claude Code iniciado en la raíz del repositorio (uso habitual) | Importación `@docs/normativa/REGLA_GENERAL_DISTRIBUCION_TRABAJO_Y_AUTORIA.md` en `CLAUDE.md`, sección «RG-001» | Claude Code carga `CLAUDE.md` y sus importaciones al iniciar cada sesión (también tras `/clear` y al compactar el contexto): el texto íntegro de esta regla queda en contexto sin que el usuario tenga que recordarla. Verificado el 2026-12-07 con Claude Code 2.1.339 en una sesión nueva. |
| Claude Code iniciado en un subdirectorio (p. ej. `frontend/`) | Hook `SessionStart` en `~/.claude/settings.json` del responsable, que ejecuta `scripts/claude/rg001-session-start.sh` | Ahí Claude Code carga el `CLAUDE.md` raíz pero no expande la importación ni lee los ajustes de proyecto de la raíz (verificado el 2026-12-07). El script inyecta las secciones 1–14 (sin el Anexo A, las notas locales ni las líneas vacías, para quedar por debajo del límite de unos 10 000 caracteres por encima del cual Claude Code solo muestra una vista previa). En la raíz no imprime nada, para no duplicar la importación. Instalado y verificado el 2026-12-07 con una sesión nueva desde `frontend/`. |
| Respaldo en cualquier caso | Resumen de la sección «RG-001» de `CLAUDE.md` + **Paso 0** de «Antes de trabajar» | Si nada de lo anterior se cargara (p. ej. otro equipo sin el hook), obligan a leer este archivo íntegro antes de cualquier implementación. |
| OpenCode / otros | `AGENTS.md` §3.8 | Referencia obligatoria a esta regla. |
| Documentación | `GIT_POLICY.md` § «Equipo y autoría» e «Historial de la política» | Enlace y registro de la incorporación. |

Si la regla crece por encima del límite de la salida del hook, el script debe recortarse de nuevo (comprobar con `echo '{"cwd":"<repo>/frontend"}' | scripts/claude/rg001-session-start.sh | wc -m`). Si este archivo se mueve o renombra, deben actualizarse en el mismo commit la importación de `CLAUDE.md`, el script `scripts/claude/rg001-session-start.sh` y las referencias de `AGENTS.md` y `GIT_POLICY.md`.

### A.2 Compatibilidad con DK-010

| Punto | DK-010 / convenciones vigentes | RG-001 | Cómo se aplican juntas |
|---|---|---|---|
| Modalidad | Ordinaria por defecto; centralizada solo con autorización expresa por funcionalidad | Claude ejecuta y atribuye con `--author` (centralizada) | RG-001 es la autorización general y permanente del responsable para la modalidad centralizada en los **trabajos nuevos**. Una decisión expresa distinta para una fase concreta prevalece (§13); p. ej., la fase RR (retirada de `RESPONSABLE_DEPENDENCIA`, DK-015) se planificó el 2026-12-07 en modalidad ordinaria, pero ese mismo día el responsable ordenó expresamente ejecutarla en **modalidad centralizada**: Claude Code implementó las tareas, cada commit lleva `--author` del integrante asignado y R0yalCode es el committer (bitácora `SIAAF-KNOWLEDGE/09-SESSION-LOGS/2026/2026-12-07-retirada-responsable-dependencia.md`). |
| Asignación | La asignación expresa por R0yalCode autoriza el `--author` (enmienda 2026-11-12) | Claude presenta la distribución antes de modificar archivos (§2.7, §11) | La matriz de §11 es la propuesta; pasa a asignada cuando R0yalCode la aprueba. Sin aprobación no se implementa ni se atribuye. |
| Identidades | Tabla exacta de integrantes | §3, §7 | Se usan solo las identidades de la tabla de `CLAUDE.md`. |
| Committer | R0yalCode; sin cambiar la configuración Git | §7 y §7.1 | Idéntico. |
| Claude Code | Nunca autor, committer ni coautor; sin menciones a IA | §7.1 | Idéntico. |
| Trazabilidad | Línea `Modalidad: implementación centralizada (DK-010, enmienda 2026-11-11) · Tarea <ID> · responsable <Identificador>`; plan y bitácora | §10, §12 | Se mantiene la línea `Modalidad:`; §10 añade el registro acumulado por integrante. |
| Reparto | Carga equilibrada y rotación de categorías | Igualdad de commits (±1 por ciclo, compensación acumulada) | Ambas: igualdad numérica **y** rotación de tipos de trabajo. |
| Ciclo pequeño | — | §4 (todos reciben tarea) frente a §4/§9/§13 (sin tareas artificiales) | Si el alcance real no admite cinco tareas genuinas, prevalece la integridad: se asignan solo tareas reales, se informa el desequilibrio y se compensa en los ciclos siguientes (§5.5). |
| Git | Flujo `main`→`develop`→ramas, `--no-ff`, pregunta antes de `main`, sin `--force`, limpieza DK-013, COSMOS | §8, §13 | Sin cambios: RG-001 no amplía ninguna autorización Git. |

### A.3 Medición del equilibrio acumulado

Base de cálculo (commits sin merges en `develop`, por autor):

```bash
git fetch origin
git shortlog -sne --no-merges origin/develop
```

El historial contiene alias anteriores a DK-010 (p. ej. `Royel`, `mark777`, commits con committer `GitHub`); al comparar, se agrupan por integrante según la tabla de identidades y se indica en el informe qué alias se asignó a quién. Los commits anteriores a RG-001 sirven de referencia, pero la compensación obligatoria (§5.5) se calcula desde la vigencia de esta regla salvo que el responsable indique otra base.
