from typing import Optional
from fastapi import APIRouter, Depends, File, UploadFile, Body
from fastapi.responses import StreamingResponse
from src.core.security import AuthenticatedStaff, get_active_staff, require_admin
from src.modules.students_padron.schemas import (
    EstudianteCreateRequest,
    EstudianteUpdate,
    NivelCreateRequest,
    NivelUpdate,
    EstudianteCreate,
)
from src.modules.students_padron.service import StudentsPadronService

router = APIRouter(prefix="/students", tags=["Módulo 2: Padrón, Niveles y QRs"])


@router.get("/niveles", summary="Listar niveles y paralelos activos")
def get_niveles(
    solo_activos: bool = True,
    _staff: AuthenticatedStaff = Depends(get_active_staff),
):
    return StudentsPadronService.list_niveles(solo_activos)


@router.post("/niveles", summary="Crear nuevo nivel o paralelo A/B (Solo Admin)")
def create_nivel(
    payload: NivelCreateRequest,
    _admin: AuthenticatedStaff = Depends(require_admin),
):
    return StudentsPadronService.create_nivel(payload)


@router.get("/", summary="Listar estudiantes del padrón (filtrable por nivel)")
def get_estudiantes(
    nivel_id: Optional[str] = None,
    _staff: AuthenticatedStaff = Depends(get_active_staff),
):
    return StudentsPadronService.list_estudiantes(nivel_id)


@router.post("/", summary="Registrar un estudiante individualmente (Solo Admin)")
def create_estudiante(
    payload: EstudianteCreateRequest,
    _admin: AuthenticatedStaff = Depends(require_admin),
):
    return StudentsPadronService.create_estudiante(payload)


@router.post("/upload-excel", summary="Importar padrón masivo desde archivo Excel .xlsx (Solo Admin)")
async def upload_excel(
    file: UploadFile = File(...),
    _admin: AuthenticatedStaff = Depends(require_admin),
):
    return await StudentsPadronService.import_excel_padron(file)


@router.get("/niveles/{nivel_id}/qr-pdf", summary="Descargar lote PDF de tarjetas QR por nivel")
def download_qr_pdf(
    nivel_id: str,
    current_user: AuthenticatedStaff = Depends(get_active_staff),
):
    pdf_buffer = StudentsPadronService.generate_level_qr_cards_pdf(nivel_id, current_user)
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="credenciales_qr_nivel_{nivel_id[:8]}.pdf"'
        },
    )

@router.post("/", summary="Crear estudiante individual de forma manual")
def create_estudiante(payload: EstudianteCreate, _admin: AuthenticatedStaff = Depends(require_admin)):
    return StudentsPadronService.create_estudiante(payload)

@router.get("/{estudiante_id}", summary="Obtener perfil completo de un estudiante")
def get_estudiante(estudiante_id: str, _staff: AuthenticatedStaff = Depends(get_active_staff)):
    return StudentsPadronService.get_estudiante(estudiante_id)

@router.put("/{estudiante_id}", summary="Actualizar datos o nivel de un estudiante")
def update_estudiante(estudiante_id: str, payload: EstudianteUpdate, _admin: AuthenticatedStaff = Depends(require_admin)):
    return StudentsPadronService.update_estudiante(estudiante_id, payload)

@router.delete("/{estudiante_id}", summary="Dar de baja (desactivar) a un estudiante")
def delete_estudiante(estudiante_id: str, _admin: AuthenticatedStaff = Depends(require_admin)):
    return StudentsPadronService.delete_estudiante(estudiante_id)

@router.put("/niveles/{nivel_id}", summary="Actualizar datos de un nivel")
def update_nivel(
    nivel_id: str, 
    payload: NivelUpdate = Body(...), # <-- El cambio clave está aquí
    _admin: AuthenticatedStaff = Depends(require_admin)
):
    return StudentsPadronService.update_nivel(nivel_id, payload)

@router.delete("/niveles/{nivel_id}", summary="Desactivar nivel (Baja Lógica)")
def delete_nivel(nivel_id: str, _admin: AuthenticatedStaff = Depends(require_admin)):
    return StudentsPadronService.delete_nivel(nivel_id)

