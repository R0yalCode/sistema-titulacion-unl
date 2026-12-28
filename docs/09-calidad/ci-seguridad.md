---
title: "Análisis de seguridad en CI"
---

# Análisis de seguridad en CI

`.github/workflows/security.yml` se ejecuta en cada pull request y en cada push a `main` y `develop`.

| Job | Qué analiza | Configuración |
|---|---|---|
| `safety` | Vulnerabilidades conocidas en las dependencias de Python | `.github/safety-policy.yml` |
| `bandit` | Patrones inseguros en el código de `backend/src` | `backend/.bandit` |
| `gitleaks` | Secretos en el historial de Git | `.gitleaks.toml` |

Cualquier hallazgo hace fallar el job. Las excepciones se declaran en su archivo de configuración, con el motivo.

- `safety` evalúa rangos de versiones: por eso los mínimos de `requirements.txt` excluyen las versiones con fallos conocidos.
- `.bandit` debe estar en formato YAML; con otro formato, Bandit no arranca.
- `safety check` está marcado como obsoleto por su proveedor. Migrar a `safety scan` está pendiente.

## En local

```bash
cd backend && bandit -r src/ -c .bandit
gitleaks git --config .gitleaks.toml .     # desde la raíz, con gitleaks instalado
```
