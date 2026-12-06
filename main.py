import os

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import Client, create_client

load_dotenv()

app = FastAPI()

SUPABASE_KEY = os.getenv("SUPABASE_KEY")
SUPABASE_URL = os.getenv("SUPABASE_URL")
mi_cliente: Client = create_client(SUPABASE_URL, SUPABASE_KEY)


class poesiaEntrantes(BaseModel):
    titulo: str
    contenido: str
    creado_en: str


class respuestasEntrantes(BaseModel):
    respuesta: str


origins = ["https://soydanielc.github.io", "http://127.0.0.1:5500"]

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_headers=["*"],
    allow_origins=origins,
    allow_methods=["GET", "PUT", "DELETE", "POST"],
)


@app.get("/")
async def bienvenida():
    return {"mensaje": "BIenvenido ususario"}


@app.get("/poemas")
async def obtener_poemas_BD():
    try:
        response = mi_cliente.table("poemas").select("*").execute()
        return {"data": response.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/poemas")
async def RegPoemas(poema: poesiaEntrantes):
    try:
        datos = {
            "titulo": poema.titulo,
            "contenido": poema.contenido,
            "creado_en": poema.creado_en,
        }
        response = mi_cliente.table("poemas").insert(datos).execute()
        return {"Mensaje": "Tu poema fue subido con exito", "data": response.data}
    except Exception as e:
        raise HTTPException(status_code=(500), detail=(e))


@app.get("/musicas")
async def musicaDB():
    try:
        response = mi_cliente.table("musicas").select("*").execute()
        return {"data": response.data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/musicas")
async def musicaEntrante(titulo: str = Form(...), archivo: UploadFile = File(...)):
    try:
        bytes_files = await archivo.read()

        direccion_archivo = f"public/{archivo.filename}"

        mi_cliente.storage.from_("canciones").upload(
            path=direccion_archivo,
            file=bytes_files,
        )

        url_publica = mi_cliente.storage.from_("canciones").get_public_url(
            direccion_archivo
        )

        response = (
            mi_cliente.table("musicas")
            .insert({"titulo": titulo, "url": url_publica})
            .execute()
        )
        return {
            "Mensaje": "Cancion subida con exito",
            "url": url_publica,
            "data": response.data,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/respuesta")
async def recibiendo_mensajes(mensaje: respuestasEntrantes):
    datos = {"respuesta": mensaje.respuesta}
    try:
        response = mi_cliente.table("respuestas").insert(datos).execute()
        return {
            "mensaje": "Tu respuesta fue recibida exitosamentes",
            "data": response.data,
        }
    except Exception as e:
        raise HTTPException(status_code=(500), detail=(e))
