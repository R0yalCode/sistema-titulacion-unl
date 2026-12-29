"""Perfil personalizable del usuario autenticado (P4).

Todas las operaciones actúan sobre la cuenta que llega autenticada: no
reciben identificadores de otro usuario, por lo que nadie puede leer ni
modificar la fotografía o el accesorio de otra persona (sin superficie
IDOR). Los datos institucionales (nombre, correo, cédula, roles) son de
solo lectura.
"""

from __future__ import annotations

from django.db import transaction

from apps.authentication.domain.accesorios_perfil import IDS_ACCESORIOS, SIN_ACCESORIO
from apps.authentication.services.foto_perfil import validar_y_normalizar

RUTA_FOTO = "/api/v1/auth/perfil/foto/"


class AccesorioNoValido(ValueError):
    pass


def datos_perfil(usuario) -> dict:
    nombre = usuario.get_full_name().strip()
    return {
        "id": str(usuario.id),
        "nombre_completo": nombre or None,
        "nombres": usuario.first_name.strip() or None,
        "apellidos": usuario.last_name.strip() or None,
        "email": usuario.email or None,
        "cedula": usuario.cedula,
        "roles": usuario.get_roles(),
        "accesorio": usuario.accesorio_perfil or None,
        "foto": (
            {
                "version": usuario.foto_perfil_version,
                "url": f"{RUTA_FOTO}?v={usuario.foto_perfil_version}",
            }
            if usuario.foto_perfil
            else None
        ),
    }


def cambiar_accesorio(usuario, accesorio: str | None) -> None:
    """Guarda el accesorio del avatar; `None` o vacío lo quita."""
    valor = accesorio or SIN_ACCESORIO
    if valor != SIN_ACCESORIO and valor not in IDS_ACCESORIOS:
        raise AccesorioNoValido(valor)
    usuario.accesorio_perfil = valor
    usuario.save(update_fields=["accesorio_perfil"])


def reemplazar_foto(
    usuario, contenido: bytes, tipo_declarado: str | None, almacen
) -> None:
    """Valida y normaliza (puede lanzar `FotoPerfilInvalida`) y sustituye la foto.

    El archivo nuevo se escribe antes de la transacción; si la base de datos
    falla, se borra (compensación). El anterior se borra solo tras el commit.
    """
    normalizada = validar_y_normalizar(contenido, tipo_declarado)
    nueva = almacen.guardar(normalizada.nombre, normalizada.contenido)
    try:
        with transaction.atomic():
            anterior = _bloquear(usuario)
            usuario.foto_perfil = nueva
            usuario.foto_perfil_version = anterior.foto_perfil_version + 1
            usuario.save(update_fields=["foto_perfil", "foto_perfil_version"])
            if anterior.foto_perfil and anterior.foto_perfil != nueva:
                ruta_anterior = anterior.foto_perfil
                transaction.on_commit(lambda: almacen.eliminar(ruta_anterior))
    except Exception:
        almacen.eliminar(nueva)
        raise


def quitar_foto(usuario, almacen) -> None:
    with transaction.atomic():
        anterior = _bloquear(usuario)
        if not anterior.foto_perfil:
            return
        usuario.foto_perfil = ""
        usuario.foto_perfil_version = anterior.foto_perfil_version + 1
        usuario.save(update_fields=["foto_perfil", "foto_perfil_version"])
        ruta_anterior = anterior.foto_perfil
        transaction.on_commit(lambda: almacen.eliminar(ruta_anterior))


def _bloquear(usuario):
    """Fila actual del usuario, bloqueada (dos cambios simultáneos se serializan)."""
    return (
        type(usuario)
        .objects.select_for_update()
        .only("foto_perfil", "foto_perfil_version")
        .get(pk=usuario.pk)
    )
