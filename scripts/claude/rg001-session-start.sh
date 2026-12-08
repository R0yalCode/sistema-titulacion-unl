#!/usr/bin/env bash
# Hook SessionStart de Claude Code (registrado en ~/.claude/settings.json del responsable,
# porque desde un subdirectorio no se leen los ajustes de proyecto de la raíz).
# Garantiza que RG-001 esté en contexto aunque la sesión se abra en un
# subdirectorio del repositorio, donde la importación @ de CLAUDE.md no se
# expande (verificado el 2026-12-07 con Claude Code 2.1.339).
# En la raíz no imprime nada: allí la importación de CLAUDE.md ya carga la regla
# y así no se duplica el texto. Solo lee archivos; nunca modifica nada.
set -u
input=$(cat 2>/dev/null || true)
cwd=$(printf '%s' "$input" | jq -r '.cwd // empty' 2>/dev/null || true)
[ -n "$cwd" ] || cwd=$PWD
root=$(git -C "$cwd" rev-parse --show-toplevel 2>/dev/null) || exit 0
regla="$root/docs/normativa/REGLA_GENERAL_DISTRIBUCION_TRABAJO_Y_AUTORIA.md"
if [ ! -f "$regla" ]; then
  echo "AVISO RG-001: no se encontró $regla. Antes de cualquier implementación, localiza la regla general de distribución del trabajo y autoría y léela íntegra; si no existe, pregunta al responsable (R0yalCode)."
  exit 0
fi
[ "$(cd "$cwd" && pwd -P)" = "$(cd "$root" && pwd -P)" ] && exit 0
# Claude Code guarda en un archivo (y solo muestra una vista previa) la salida de
# un hook que supera unos 10 000 caracteres. Por eso se inyectan las secciones
# normativas 1-14 sin el Anexo A, sin las notas locales ("> ", cabecera de
# vigencia/lectura) y sin líneas vacías; el texto normativo no se altera.
echo "RG-001 (lectura obligatoria; inyectada por hook SessionStart, sesión en subdirectorio). Texto normativo §1-14; Anexo A en $regla:"
sed '/^## Anexo A/,$d' "$regla" | grep -v -e '^\*\*Vigencia' -e '^\*\*Lectura automática' -e '^> ' -e '^---$' -e '^[[:space:]]*$'
