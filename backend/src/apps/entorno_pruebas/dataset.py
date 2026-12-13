"""Definición determinista del dataset institucional de pruebas (`sgt-siaaf-v2`).

Tres cuentas principales por rol (A sin actividad, B a medias, C completo) y
cinco estudiantes de apoyo (D–H), porque cada estudiante solo puede tener un
expediente activo (RN-001) y los demás roles necesitan expedientes en otras
etapas. Cada letra de personal trabaja en un ámbito propio:

- A: sin expedientes en su carrera ni en su facultad.
- B: expedientes en curso, uno por etapa del trámite.
- C: un único expediente, terminado.

Identidades FICTICIAS: por defecto `Estudiante B de Prueba`; una instalación local
puede darles nombres corrientes con un archivo que no se versiona
(`identidades.py`). El dominio
`.example` está reservado por la RFC 2606. Las cédulas empiezan por `99`, que no
corresponde a ninguna provincia. El catálogo académico es SIMULADO (`MOCK-…`,
`es_simulada=True`); no es el catálogo oficial de la UNL.
"""

from dataclasses import dataclass

LOTE = "sgt-siaaf-v2"
DOMINIO_CORREO = "sgt-siaaf.example"
#: Prefijo de los correos locales creados con `--correo-institucional`.
PREFIJO_CORREO_LOCAL = "sgtdemo"

#: Roles verificados en el código (RBAC_MATRIX y tabla Role). No se crean
#: roles nuevos.
ROLES = (
    "ESTUDIANTE",
    "SECRETARIA_CARRERA",
    "DIRECTOR_CARRERA",
    "SECRETARIO_ABOGADO",
    "ANALISTA_APOYO",
    "DECANO",
    "ADMINISTRADOR",
)

#: Etiqueta visible de cada rol. Los nombres se derivan del rol y de la letra,
#: de modo que no pueden confundirse con los de una persona.
ETIQUETA_ROL = {
    "ESTUDIANTE": "Estudiante",
    "SECRETARIA_CARRERA": "Secretaría",
    "DIRECTOR_CARRERA": "Dirección",
    "SECRETARIO_ABOGADO": "Abogacía",
    "ANALISTA_APOYO": "Analista",
    "DECANO": "Decanato",
    "ADMINISTRADOR": "Administración",
}


@dataclass(frozen=True)
class FacultadDataset:
    codigo: str
    nombre: str


@dataclass(frozen=True)
class CarreraDataset:
    codigo: str
    nombre: str
    facultad: str


FACULTADES = (
    FacultadDataset("MOCK-FSH", "Facultad de la Salud Humana"),
    # Ya la crea `seed_mock_sga`; se reutiliza con el mismo código.
    FacultadDataset(
        "MOCK-FEIRNNR",
        "Facultad de la Energía, las Industrias y los Recursos Naturales "
        "No Renovables",
    ),
    FacultadDataset("MOCK-FCEA", "Facultad de Ciencias Económicas y Administrativas"),
)
CARRERAS = (
    CarreraDataset("MOCK-ENFERMERIA", "Enfermería", "MOCK-FSH"),
    CarreraDataset("MOCK-COMPUTACION", "Computación", "MOCK-FEIRNNR"),
    CarreraDataset("MOCK-CONTABILIDAD", "Contabilidad y Auditoría", "MOCK-FCEA"),
)
FACULTAD_DE = {c.codigo: c.facultad for c in CARRERAS}

#: Ámbito de cada letra (personal y estudiantes principales).
CARRERA_DE = {
    "A": "MOCK-ENFERMERIA",
    "B": "MOCK-COMPUTACION",
    "C": "MOCK-CONTABILIDAD",
}

# Escenarios de los estudiantes. Solo usan estados y servicios que existen.
SIN_EXPEDIENTE = "sin_expediente"
BORRADOR_CON_DOCUMENTOS = "borrador_con_documentos"
ENVIADA = "enviada"
EN_VERIFICACION = "en_verificacion"
OBSERVADA = "observada"
INFORME_EMITIDO = "informe_emitido"
DECLARADA_APTA = "declarada_apta"

#: letra -> (letra del ámbito, escenario). A, B y C son las principales.
ESTUDIANTES = {
    "A": ("A", SIN_EXPEDIENTE),
    "B": ("B", BORRADOR_CON_DOCUMENTOS),
    "C": ("C", DECLARADA_APTA),
    "D": ("B", ENVIADA),
    "E": ("B", EN_VERIFICACION),
    "F": ("B", INFORME_EMITIDO),
    "G": ("B", DECLARADA_APTA),
    "H": ("B", OBSERVADA),
}
PRINCIPALES = ("A", "B", "C")
DESCRIPCION_PERSONAL = {
    "A": "sin actividad en su ámbito",
    "B": "trabajo en curso",
    "C": "trabajo terminado",
}

#: Ámbito que cada rol usa realmente (core/adapters/scope_filter.py y
#: servicios de verificación y resoluciones).
AMBITO_CARRERA = ("SECRETARIA_CARRERA", "DIRECTOR_CARRERA")
AMBITO_FACULTAD = (
    "SECRETARIO_ABOGADO",
    "ANALISTA_APOYO",
    "DECANO",
)


#: Nombre de usuario base de cada rol: `<base>.<letra>`.
USUARIO_ROL = {
    "ESTUDIANTE": "estudiante",
    "SECRETARIA_CARRERA": "secretaria",
    "DIRECTOR_CARRERA": "director",
    "SECRETARIO_ABOGADO": "abogado",
    "ANALISTA_APOYO": "analista",
    "DECANO": "decano",
    "ADMINISTRADOR": "administrador",
}


@dataclass(frozen=True)
class Persona:
    rol: str
    letra: str
    numero: int  # 1..26, único en el dataset
    carrera: str | None
    facultad: str | None
    escenario: str | None
    #: (nombres, apellidos) y usuario propios; sin ellos se derivan del rol.
    identidad: tuple[str, str] | None = None
    usuario: str | None = None

    @property
    def clave(self) -> str:
        return f"usuario:{self.rol}:{self.letra}"

    @property
    def nombres(self) -> str:
        return self.identidad[0] if self.identidad else ETIQUETA_ROL[self.rol]

    @property
    def apellidos(self) -> str:
        return self.identidad[1] if self.identidad else f"{self.letra} de Prueba"

    @property
    def cedula(self) -> str:
        return f"99{self.numero:08d}"

    @property
    def principal(self) -> bool:
        return self.letra in PRINCIPALES

    @property
    def descripcion(self) -> str:
        if self.rol == "ESTUDIANTE":
            return self.escenario
        if self.rol == "ADMINISTRADOR":
            return "alcance global (todos los expedientes)"
        return DESCRIPCION_PERSONAL[self.letra]

    def candidatos_usuario(self) -> list[str]:
        """Nombres de usuario posibles. El propio no tiene alternativas."""
        if self.usuario:
            return [self.usuario]
        base = f"{USUARIO_ROL[self.rol]}.{self.letra.lower()}"
        return [base, f"{base}.v2", f"{base}.v3"]


def personas() -> list[Persona]:
    resultado: list[Persona] = []
    for rol in ROLES:
        for letra in ESTUDIANTES if rol == "ESTUDIANTE" else PRINCIPALES:
            ambito, escenario = letra, None
            if rol == "ESTUDIANTE":
                ambito, escenario = ESTUDIANTES[letra]
            carrera = CARRERA_DE[ambito]
            facultad = FACULTAD_DE[carrera]
            if rol not in ("ESTUDIANTE", *AMBITO_CARRERA):
                carrera = None
                if rol not in AMBITO_FACULTAD:  # ADMINISTRADOR: sin ámbito
                    facultad = None
            resultado.append(
                Persona(
                    rol=rol,
                    letra=letra,
                    numero=len(resultado) + 1,
                    carrera=carrera,
                    facultad=facultad,
                    escenario=escenario,
                )
            )
    return resultado
