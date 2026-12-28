---
title: "Módulo: resoluciones"
---

# M-05 — resoluciones

| Campo | Valor |
|---|---|
| Objetivo | Emitir el Informe de Aptitud (Providencia N.º 590) y registrar la Declaratoria de Aptitud (Memorando N.º 162), con PDF institucional |
| Roles | Secretario Abogado (informe), Decano (declaratoria), Administrador |

## Modelos

| Modelo | Campos clave | Restricciones |
|---|---|---|
| `InformeAptitud` | `numero_providencia` único (`PROV-590-AAAA-NNNN`), `dictamen` (APTO/NO APTO), `archivo_informe_path` | OneToOne PROTECT con expediente |
| `DeclaratoriaAptitud` | `numero_memorando` único (`MEM-162-AAAA-NNNN`), `archivo_memorando_firmado_path` | OneToOne PROTECT con expediente |

## Endpoints

| Método | Ruta | Caso de uso |
|---|---|---|
| POST | `/api/v1/informes/` | Emitir informe + PDF Providencia 590 + expediente→INFORME_EMITIDO + notificar Decanos |
| POST | `/api/v1/declaratorias/` | Registrar memorando firmado (multipart) + expediente→DECLARADA_APTA + notificar actor y copias |
| GET | `/api/v1/expedientes/{id}/resoluciones/{informe\|memorando}/` | Descargar el PDF de la resolución |

## Reglas de negocio

1. Informe: solo Secretario Abogado; checklist 100 % VERIFICADO (RN-003); sin informe previo; **rechaza dictamen NO APTO**; genera y persiste el PDF (ReportLab).
2. Declaratoria: solo Decano; exige INFORME_EMITIDO y informe existente; valida el PDF del memorando firmado (FirmaEC simulado, DEC-04); autogenera numeración si falta; persiste el archivo con rollback si falla el disco.
3. Numeración correlativa anual; los números son únicos y los documentos inmutables.

## Generación de PDF

`PDFGeneratorAdapter` (ReportLab): Providencia 590 y Memorando 162 con encabezado institucional; escritura en almacenamiento privado (`MEDIA_ROOT/private/resoluciones` o `PRIVATE_MEDIA_ROOT`).

## Limitaciones

- La firma electrónica está simulada: el Decano carga el memorando ya firmado (DEC-04).
