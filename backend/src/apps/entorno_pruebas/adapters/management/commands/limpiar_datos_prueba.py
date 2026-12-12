"""Retira las cuentas de prueba, sus trámites y los archivos sin registro.

Simula por defecto. Para ejecutar hay que escribir el nombre de la base::

    python manage.py limpiar_datos_prueba
    python manage.py limpiar_datos_prueba --ejecutar --confirmar-base sgt_siaaf
    python manage.py limpiar_datos_prueba --archivos --ejecutar --confirmar-base …

Haga antes un respaldo: no se puede deshacer. Reglas en `limpieza.py`.
"""

from django.core.management.base import BaseCommand, CommandError
from django.db import connection

from apps.entorno_pruebas import limpieza
from core.adapters.entorno_demo import exigir_entorno_de_demostracion


class Command(BaseCommand):
    help = "Retira los datos de prueba (simulación por defecto; solo desarrollo)."

    def add_arguments(self, parser):
        parser.add_argument("--ejecutar", action="store_true", help="Borra de verdad.")
        parser.add_argument(
            "--confirmar-base", default="", help="Nombre exacto de la base de datos."
        )
        parser.add_argument(
            "--archivos",
            action="store_true",
            help=(
                "En lugar de registros, borra los archivos privados que ningún "
                "registro referencia. Úselo después de limpiar y migrar."
            ),
        )

    def handle(self, *args, **options):
        exigir_entorno_de_demostracion("limpiar_datos_prueba")
        base = str(connection.settings_dict["NAME"])
        if options["ejecutar"] and options["confirmar_base"] != base:
            raise CommandError(
                f"Escriba --confirmar-base {base} para ejecutar. No se borró nada."
            )
        if options["archivos"]:
            self._archivos(options["ejecutar"])
        else:
            self._registros(options["ejecutar"])
        if not options["ejecutar"]:
            self.stdout.write("Simulación: no se borró nada.")

    def _registros(self, borrar):
        try:
            plan = limpieza.planificar()
        except limpieza.LimpiezaNoSegura as error:
            raise CommandError(f"{error} No se borró nada.") from error
        conteos = limpieza.ejecutar(plan) if borrar else plan.conteos()
        for etiqueta, cantidad in conteos.items():
            self.stdout.write(f"  {etiqueta:<26} {cantidad}")
        self.stdout.write(
            "Cuentas conservadas: " + (", ".join(sorted(plan.conservadas)) or "ninguna")
        )

    def _archivos(self, borrar):
        rutas = limpieza.archivos_sin_registro() + limpieza.fotos_sin_registro()
        if borrar:
            cantidad, octetos = limpieza.borrar_archivos(rutas)
        else:
            cantidad, octetos = len(rutas), sum(r.stat().st_size for r in rutas)
        self.stdout.write(f"  Archivos sin registro: {cantidad} ({octetos} bytes)")
