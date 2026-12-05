from io import BytesIO
import logging
from typing import Optional
import unicodedata
import openpyxl
import qrcode
from fastapi import HTTPException, UploadFile, status
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas
from src.core.config import settings
from src.core.database import get_supabase_admin
from src.core.security import AuthenticatedStaff
from src.modules.students_padron.schemas import (
    EstudianteCreateRequest,
    NivelCreateRequest,
)

logger = logging.getLogger("catepass.padron")
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

# Diccionario para que los niveles del Excel coincidan con la base de datos
NIVEL_ALIASES = {
    "iniciacion": "inicial",
    "inicial": "inicial",
    "1 comunion": "primero de comunion",
    "1ra comunion": "primero de comunion",
    "primera comunion": "primero de comunion",
    "1ro de comunion": "primero de comunion",
    "primero de comunion": "primero de comunion",
    "2 comunion": "segundo de comunion",
    "2da comunion": "segundo de comunion",
    "segunda comunion": "segundo de comunion",
    "2do de comunion": "segundo de comunion",
    "segundo de comunion": "segundo de comunion",
    "ano biblico": "ano biblico",
    "1 confirmacion": "primero de confirmacion",
    "1ra confirmacion": "primero de confirmacion",
    "primera confirmacion": "primero de confirmacion",
    "1ro de confirmacion": "primero de confirmacion",
    "primero de confirmacion": "primero de confirmacion",
    "2 confirmacion": "segundo de confirmacion",
    "2da confirmacion": "segundo de confirmacion",
    "segunda confirmacion": "segundo de confirmacion",
    "2do de confirmacion": "segundo de confirmacion",
    "segundo de confirmacion": "segundo de confirmacion",
}

def _normalize_pase(val: Optional[str]) -> str:
    if not val:
        return "no_requiere"
    clean = str(val).strip().lower()
    if "no requiere" in clean:
        return "no_requiere"
    if "entregado" in clean or clean in ("si", "sí"):
        return "entregado"
    if "faltante" in clean or "pendiente" in clean or clean == "no":
        return "faltante"
    return "no_requiere"

def _normalize_bautizo(val: Optional[str]) -> str:
    if not val:
        return "faltante"
    clean = str(val).strip().lower()
    if "entregado" in clean or clean in ("si", "sí"):
        return "entregado"
    return "faltante"

class StudentsPadronService:
    @staticmethod
    def create_estudiante(payload):
        db = get_supabase_admin()
        
        # Convertimos a diccionario excluyendo nulos
        data = payload.model_dump(exclude_unset=True)
        if "fecha_nacimiento" in data and data["fecha_nacimiento"]:
            data["fecha_nacimiento"] = data["fecha_nacimiento"].isoformat()
            
        res = db.table("estudiantes").insert(data).execute()
        return res.data[0] if res.data else {}

    @staticmethod
    def get_estudiante(estudiante_id: str):
        db = get_supabase_admin()
        res = db.table("estudiantes").select("*, niveles(nombre_nivel, paralelo)").eq("id_estudiante", estudiante_id).maybe_single().execute()
        
        if not res or not res.data:
            raise HTTPException(status_code=404, detail="Estudiante no encontrado")
        return res.data

    @staticmethod
    def update_estudiante(estudiante_id: str, payload):
        db = get_supabase_admin()
        data = payload.model_dump(exclude_unset=True)
        
        if "fecha_nacimiento" in data and data["fecha_nacimiento"]:
            data["fecha_nacimiento"] = data["fecha_nacimiento"].isoformat()
            
        if not data:
            return {}
            
        res = db.table("estudiantes").update(data).eq("id_estudiante", estudiante_id).execute()
        return res.data[0] if res.data else {}

    @staticmethod
    def delete_estudiante(estudiante_id: str):
        db = get_supabase_admin()
        # Soft-delete: Solo desactivamos para no romper el historial de asistencia ni de eventos
        res = db.table("estudiantes").update({"estado_activo": False}).eq("id_estudiante", estudiante_id).execute()
        return {"mensaje": "Estudiante dado de baja correctamente"}
    
    @staticmethod
    def update_nivel(nivel_id: str, payload: NivelUpdate):
        admin_db = get_supabase_admin()
        
        # Extraemos los datos a actualizar, omitiendo los nulos
        data = payload.model_dump(exclude_unset=True)
        
        if not data:
            return {}
            
        res = admin_db.table("niveles").update(data).eq("id_nivel", nivel_id).execute()
        
        if not res or not res.data:
            raise HTTPException(status_code=404, detail="Nivel no encontrado o no se pudo actualizar.")
            
        return res.data[0]

    @staticmethod
    def delete_nivel(nivel_id: str):
        admin_db = get_supabase_admin()
        res = admin_db.table("niveles").update({"estado_activo": False}).eq("id_nivel", nivel_id).execute()
        return {"mensaje": "Nivel desactivado correctamente"}


    @staticmethod
    def list_niveles(solo_activos: bool = True) -> list:
        admin_db = get_supabase_admin()
        query = admin_db.table("niveles").select("*").order("created_at")
        if solo_activos:
            query = query.eq("estado_activo", True)
        return query.execute().data or []

    @staticmethod
    def create_nivel(payload: NivelCreateRequest) -> dict:
        admin_db = get_supabase_admin()
        res = (
            admin_db.table("niveles")
            .insert(
                {
                    "nombre_nivel": payload.nombre_nivel.strip(),
                    "paralelo": payload.paralelo.strip(),
                    "horario": payload.horario.strip(),
                    "estado_activo": True,
                }
            )
            .execute()
        )
        return res.data[0]

    @staticmethod
    def list_estudiantes(nivel_id: Optional[str] = None) -> list:
        admin_db = get_supabase_admin()
        query = (
            admin_db.table("estudiantes")
            .select("*, niveles(nombre_nivel, paralelo, horario)")
            .eq("estado_activo", True)
            .order("apellidos")
        )
        if nivel_id:
            query = query.eq("nivel_id", nivel_id)
        return query.execute().data or []

    @staticmethod
    def create_estudiante(payload: EstudianteCreateRequest) -> dict:
        admin_db = get_supabase_admin()
        data = payload.model_dump()
        if data.get("fecha_nacimiento"):
            data["fecha_nacimiento"] = data["fecha_nacimiento"].isoformat()
        res = admin_db.table("estudiantes").insert(data).execute()
        return res.data[0]

    @staticmethod
    def _normalizar_texto(texto) -> str:
        if texto is None:
            return ""
        texto = " ".join(str(texto).strip().lower().split())
        texto = "".join(
            c for c in unicodedata.normalize("NFD", texto)
            if unicodedata.category(c) != "Mn"
        )
        return texto

    @staticmethod
    def _resolver_nivel_id(nivel_raw: str, mapa_niveles: dict) -> Optional[str]:
        norm = StudentsPadronService._normalizar_texto(nivel_raw)
        if not norm:
            return None

        paralelo = "unico"
        base = norm
        if norm.endswith(" a"):
            paralelo = "a"
            base = norm[:-2].strip()
        elif norm.endswith(" b"):
            paralelo = "b"
            base = norm[:-2].strip()

        canonico = NIVEL_ALIASES.get(base, base)
        return (
            mapa_niveles.get((canonico, paralelo))
            or mapa_niveles.get((canonico, "unico"))
        )

    @staticmethod
    async def import_excel_padron(file: UploadFile):
        logger.info("Iniciando importación de archivo: %s", file.filename)
        contents = await file.read()

        try:
            admin_db = get_supabase_admin()

            # 1. Cargar niveles de Supabase
            niveles_db = (
                admin_db.table("niveles")
                .select("id_nivel, nombre_nivel, paralelo")
                .eq("estado_activo", True)
                .execute()
                .data
                or []
            )
            mapa_niveles = {}
            for n in niveles_db:
                nom_norm = StudentsPadronService._normalizar_texto(n.get("nombre_nivel", ""))
                par_norm = StudentsPadronService._normalizar_texto(n.get("paralelo") or "unico")
                mapa_niveles[(nom_norm, par_norm)] = n["id_nivel"]

            # 2. Cargar estudiantes existentes para evitar duplicados exactos
            estudiantes_db = (
                admin_db.table("estudiantes")
                .select("nombres, apellidos")
                .execute()
                .data
                or []
            )
            estudiantes_existentes = {
                f"{StudentsPadronService._normalizar_texto(e.get('nombres', ''))}|{StudentsPadronService._normalizar_texto(e.get('apellidos', ''))}"
                for e in estudiantes_db
            }

            # 3. Leer libro Excel con openpyxl
            wb = openpyxl.load_workbook(BytesIO(contents), data_only=True)
            ws = wb.active
            rows = list(ws.iter_rows(values_only=True))

            header_row_index = -1
            for idx, row in enumerate(rows[:10]):
                if not row:
                    continue
                row_str = " ".join(
                    StudentsPadronService._normalizar_texto(val)
                    for val in row
                    if val is not None
                )
                if "nombres" in row_str and "apellidos" in row_str:
                    header_row_index = idx
                    break

            if header_row_index == -1:
                raise HTTPException(
                    status_code=400,
                    detail="No se encontraron las columnas 'Nombres' y 'Apellidos' en las primeras 10 filas.",
                )

            raw_headers = rows[header_row_index]
            headers = [
                StudentsPadronService._normalizar_texto(h) if h is not None else ""
                for h in raw_headers
            ]

            column_mapping = {
                "nombres": ["nombres", "nombre", "nombres completos"],
                "apellidos": ["apellidos", "apellido"],
                "nivel": ["nivel de catequesis", "nive de catequesis", "nivel", "curso"],
                "representante": ["representante", "nombre representante", "padre o madre"],
                "telefono": ["numero", "telefono", "celular", "num telefono"],
                "edad": ["edad", "anos"],
                "pase_nivel": ["pase de nivel", "pasa de nivel", "pasa nivel", "pase"],
                "bautizo": ["fe bautizo", "bautizo", "fe de bautismo", "bautizado"],
            }

            matched_indices = {}
            for target_key, possible_names in column_mapping.items():
                for col_idx, col_name in enumerate(headers):
                    if col_name in possible_names:
                        matched_indices[target_key] = col_idx
                        break

            if "nombres" not in matched_indices or "apellidos" not in matched_indices:
                raise HTTPException(
                    status_code=400,
                    detail="Las columnas requeridas (Nombres, Apellidos) no coinciden.",
                )

            estudiantes_a_insertar = []
            filas_con_error = []
            filas_duplicadas = []
            estudiantes_en_este_excel = set()

            for excel_row_num, row in enumerate(
                rows[header_row_index + 1 :], start=header_row_index + 2
            ):
                if not row:
                    continue

                def get_cell(key: str):
                    idx = matched_indices.get(key)
                    if idx is None or idx >= len(row):
                        return None
                    return row[idx]

                nombres_val = get_cell("nombres")
                apellidos_val = get_cell("apellidos")
                nombres = " ".join(str(nombres_val).strip().split()) if nombres_val is not None else ""
                apellidos = " ".join(str(apellidos_val).strip().split()) if apellidos_val is not None else ""

                if not nombres or not apellidos or nombres.lower() == "nan":
                    continue

                llave_unica = f"{StudentsPadronService._normalizar_texto(nombres)}|{StudentsPadronService._normalizar_texto(apellidos)}"
                if llave_unica in estudiantes_existentes or llave_unica in estudiantes_en_este_excel:
                    filas_duplicadas.append(f"{nombres} {apellidos}")
                    continue

                estudiantes_en_este_excel.add(llave_unica)

                nivel_val = get_cell("nivel")
                nivel_raw = str(nivel_val).strip() if nivel_val is not None else ""
                nivel_id = StudentsPadronService._resolver_nivel_id(nivel_raw, mapa_niveles)

                if not nivel_id:
                    filas_con_error.append(f"{nombres} {apellidos} (Nivel: '{nivel_raw}')")
                    continue

                rep_val = get_cell("representante")
                representante = str(rep_val).strip() if rep_val is not None and str(rep_val).strip() else None

                tel_val = get_cell("telefono")
                if tel_val is None:
                    telefono = None
                elif isinstance(tel_val, float) and tel_val.is_integer():
                    telefono = str(int(tel_val))
                else:
                    telefono = str(tel_val).strip() or None

                edad_val = get_cell("edad")
                try:
                    edad = (
                        int(float(str(edad_val).strip()))
                        if edad_val is not None and str(edad_val).strip() != ""
                        else None
                    )
                except ValueError:
                    edad = None

                pase_raw = str(get_cell("pase_nivel") or "").strip()
                bautizo_raw = str(get_cell("bautizo") or "").strip()

                estudiantes_a_insertar.append({
                    "nombres": nombres,
                    "apellidos": apellidos,
                    "nivel_id": nivel_id,
                    "nombre_representante": representante,
                    "numero_representante": telefono, # <--- CORREGIDO SEGÚN SUPABASE
                    "edad_registrada": edad,
                    "pase_nivel": _normalize_pase(pase_raw),
                    "fe_bautizo": _normalize_bautizo(bautizo_raw),
                    "estado_activo": True,
                })

            if not estudiantes_a_insertar:
                error_msg = "No se insertó ningún estudiante. "
                if filas_con_error:
                    error_msg += f"Niveles no reconocidos: {', '.join(filas_con_error[:3])}."
                elif filas_duplicadas:
                    error_msg += f"Todos ya estaban registrados ({len(filas_duplicadas)} duplicados)."
                else:
                    error_msg += "El archivo no contiene filas válidas."
                logger.warning("Importación sin inserciones: %s", error_msg)
                raise HTTPException(status_code=400, detail=error_msg)

            logger.info("Insertando %d estudiantes en Supabase...", len(estudiantes_a_insertar))
            admin_db.table("estudiantes").insert(estudiantes_a_insertar).execute()

            mensaje = f"Se insertaron {len(estudiantes_a_insertar)} estudiantes."
            if filas_duplicadas:
                mensaje += f" Omitidos por duplicidad: {len(filas_duplicadas)}."
            if filas_con_error:
                mensaje += f" Omitidos por nivel inválido: {len(filas_con_error)}."

            return {
                "message": mensaje,
                "total_inserted": len(estudiantes_a_insertar),
                "errors": filas_con_error,
                "duplicates": filas_duplicadas,
            }

        except HTTPException:
            raise
        except Exception as e:
            logger.exception("Error inesperado importando Excel")
            raise HTTPException(status_code=500, detail=f"Error procesando el archivo: {str(e)}")

    @staticmethod
    def generate_level_qr_cards_pdf(nivel_id: str, current_user) -> BytesIO:
        admin_db = get_supabase_admin()
        
        # 1. Obtener estudiantes del nivel
        response = (
            admin_db.table("estudiantes")
            .select("id_estudiante, nombres, apellidos, niveles(nombre_nivel, paralelo)")
            .eq("nivel_id", nivel_id)
            .eq("estado_activo", True)
            .order("apellidos")
            .execute()
        )
        estudiantes = response.data or []
        
        if not estudiantes:
            raise HTTPException(status_code=404, detail="No hay estudiantes activos en este nivel.")

        # 2. Configurar el lienzo PDF (A4)
        buffer = BytesIO()
        c = canvas.Canvas(buffer, pagesize=A4)
        width, height = A4
        
        # Medidas de los carnets (85mm x 55mm - Tamaño estándar tarjeta de crédito)
        margin_x = 15 * mm
        margin_y = 15 * mm
        card_w = 85 * mm
        card_h = 55 * mm
        spacing_x = 10 * mm
        spacing_y = 5 * mm

        # 3. Dibujar la cuadrícula
        for i, est in enumerate(estudiantes):
            # Salto de página cada 10 carnets
            if i > 0 and i % 10 == 0:
                c.showPage()
                
            row = (i % 10) // 2
            col = (i % 10) % 2
            
            x = margin_x + col * (card_w + spacing_x)
            y = height - margin_y - (row + 1) * (card_h + spacing_y)

            # --- DIBUJO DE LA CREDENCIAL ---
            # Borde
            c.setStrokeColor(colors.HexColor("#0A3875"))
            c.setLineWidth(1)
            c.rect(x, y, card_w, card_h)

            # Cabecera Navy
            c.setFillColor(colors.HexColor("#0A3875"))
            c.rect(x, y + card_h - 12*mm, card_w, 12*mm, fill=1)
            
            # Texto Cabecera
            c.setFillColor(colors.white)
            c.setFont("Helvetica-Bold", 10)
            c.drawString(x + 5*mm, y + card_h - 8*mm, "CatePass - San Juan Bautista")

            # Generar QR en memoria
            qr = qrcode.QRCode(box_size=10, border=1)
            qr.add_data(est["id_estudiante"])
            qr.make(fit=True)
            img = qr.make_image(fill_color="#0A3875", back_color="white")
            
            img_buffer = BytesIO()
            img.save(img_buffer, format="PNG")
            img_buffer.seek(0)
            
            # Dibujar QR (a la derecha)
            c.drawImage(ImageReader(img_buffer), x + card_w - 28*mm, y + 5*mm, width=23*mm, height=23*mm)

            # Datos del Estudiante
            c.setFillColor(colors.black)
            c.setFont("Helvetica-Bold", 10)
            nombres = est.get("nombres", "")[:28]
            apellidos = est.get("apellidos", "")[:28]
            
            c.drawString(x + 5*mm, y + card_h - 22*mm, apellidos)
            c.drawString(x + 5*mm, y + card_h - 27*mm, nombres)

            # Datos del Nivel
            c.setFont("Helvetica", 9)
            c.setFillColor(colors.HexColor("#06265A"))
            nivel_data = est.get("niveles", {})
            nivel_str = f"{nivel_data.get('nombre_nivel', '')} - {nivel_data.get('paralelo', '')}"
            c.drawString(x + 5*mm, y + card_h - 35*mm, nivel_str[:35])

            # ID en texto pequeño abajo
            c.setFont("Helvetica", 6)
            c.setFillColor(colors.gray)
            c.drawString(x + 5*mm, y + 5*mm, f"ID: {est['id_estudiante']}")

        c.save()
        buffer.seek(0)
        return buffer