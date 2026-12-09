/* ------------------------------------------------------------------------------------- */
/*                          CONFIGURACIÓN DEL BACKEND (PROGEN Conecta)                    */
/* ------------------------------------------------------------------------------------- */
/*
  Único lugar donde se define a qué Conecta llama el formulario.

  - Abierto en local (localhost, 127.0.0.1 o como archivo): backend local.
  - Publicado: Conecta en producción.

  En el .env de Conecta, el dominio de este sitio debe estar en PQRS_WEB_ORIGENES
  (eso también lo habilita en CORS). Contrato: portal-progen-backend/docs/pqrs-web-api.md.
*/
const CONECTA_API_LOCAL = "http://localhost:3000/api/v1";
const CONECTA_API_PRODUCCION = "https://portal-conecta.progen.com.co/api/v1";

const ES_LOCAL =
  location.protocol === "file:" ||
  ["localhost", "127.0.0.1"].indexOf(location.hostname) !== -1;

const PQRS_API_URL =
  (ES_LOCAL ? CONECTA_API_LOCAL : CONECTA_API_PRODUCCION) + "/externo/pqrs-web";
