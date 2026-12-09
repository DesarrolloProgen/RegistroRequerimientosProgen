# RegistroRequerimientosProgen

Formulario web de PQRS de PROGEN para Señalización, Instrumentación y Envases (HTML + jQuery + Bootstrap, sin
build). RoyalCondor tiene su propio formulario (`RegistroRequerimientos`). Es un sitio estático: el navegador llama
directo a la API pública del formulario en PROGEN Conecta (`/api/v1/externo/pqrs-web`), igual que
`RegistroRequerimientos`. No hay backend propio ni Logic App. Las PQRS quedan en Conecta, en Requerimientos Clientes.

El contrato completo está en `portal-progen-backend/docs/pqrs-web-api.md`.

## Configuración

Todo está en `js/config.js`: en local (`localhost`, `127.0.0.1` o abierto como archivo) usa
`http://localhost:3000/api/v1`; publicado, `https://portal-conecta.progen.com.co/api/v1`.

En el `.env` de Conecta, `PQRS_WEB_ORIGENES` debe incluir el origen exacto de este formulario (además del de
`RegistroRequerimientos`). Otro origen recibe 403.

Las reglas propias de este formulario están al inicio de `js/validaciones.js`:

- `?division_comercial=Señalización` en el enlace: oculta la división y el tipo de cliente; radica como
  `Usuario Final`.
- `?division_comercial=Instrumentación`: oculta la división; el tipo de cliente es `Usuario Final` o `Distribuidor`.
- La lista de divisiones es la de líneas de Conecta sin `RoyalCondor`.

## Cómo funciona

1. Al cargar, `GET /formulario?linea=Señalización` trae las listas (categoría, tipo de cliente, documento, línea),
   los equipos de Señalización (opciones de `equipo` con `linea = Señalización` en Conecta), departamentos, los
   límites de los adjuntos y el token del formulario. Si falla, se usa la última copia guardada en el navegador y el
   token se vuelve a pedir al enviar.
2. Al enviar, `POST /` radica con ese token. Reintentar con el mismo token no duplica la PQRS. El campo oculto
   `sitioWeb` es una trampa para bots.
3. Con el token de la PQRS que devuelve la radicación, cada archivo se sube en tres pasos: `POST /:numero/adjuntos`,
   `PUT .../archivo` y `POST .../confirmar`.
4. Tras radicar se pide un formulario nuevo para la siguiente PQRS.

## Correr en local

1. Levanta Conecta (puerto 3000) con `PQRS_WEB_SECRETO` y `PQRS_WEB_ORIGENES=http://localhost:5500`.
2. Sirve esta carpeta con Live Server de VS Code (puerto 5500) o `python3 -m http.server 5500 --bind 127.0.0.1` y
   abre `http://localhost:5500` (con `localhost`, no `127.0.0.1`: el origen debe coincidir exactamente). Agrega
   `?division_comercial=Señalización` para probar el enlace de Señalización.
