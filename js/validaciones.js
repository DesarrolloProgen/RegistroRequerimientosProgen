/* ------------------------------------------------------------------------------------- */
/*                                       VARIABLES                                       */
/* ------------------------------------------------------------------------------------- */
const form = document.forms[0];
const nombre = document.getElementById("nombre");
const correo = document.getElementById("correo");
const ID = document.getElementById("ID");
const NID = document.getElementById("NID");
const departamento = document.getElementById("Departamento");
const municipio = document.getElementById("municipio");
const direccion = document.getElementById("direccion");
const c_requerimiento = document.getElementById("categoria_requerimiento");
const equipos = document.getElementById("EquiposSenalizacion");
const detalle_requerimiento = document.getElementById("detalle_requerimiento");
const tipo_cliente = document.getElementById("t_cliente");
const telefono = document.getElementById("telefono");
const politica = document.getElementById("politica");
const division_comercial = document.getElementById("division_comercial");
const nombre_cliente_final = document.getElementById("nombre_cliente_final");
const documento_cliente_final = document.getElementById("documento_cliente_final");
const correo_cliente_final = document.getElementById("correo_cliente_final");
const buttonSubmit = document.getElementById("boton");

const PLACEHOLDER = "Selecciona una opción";
// Líneas (divisiones comerciales) del catálogo de Conecta. RoyalCondor tiene su propio
// formulario (RegistroRequerimientos), así que aquí no se ofrece.
const LINEA_SENALIZACION = "Señalización";
const LINEA_INSTRUMENTACION = "Instrumentación";
const LINEAS_EXCLUIDAS = ["RoyalCondor"];
// Con ?division_comercial=Señalización no se pregunta el tipo de cliente: se radica con este.
const TIPO_CLIENTE_SENALIZACION = "Usuario Final";
// Con ?division_comercial=Instrumentación solo se ofrecen estos tipos de cliente.
const TIPOS_CLIENTE_INSTRUMENTACION = ["Usuario Final", "Distribuidor"];

// Respuesta de GET /formulario de Conecta (sin el token): listas, límites de adjuntos y departamentos
let catalogo = null;

const params = new URLSearchParams(window.location.search);
const param_division_comercial = params.get("division_comercial");
if (param_division_comercial) {
  document.getElementById("row_division_comercial").style.display = "none";
  if (param_division_comercial == LINEA_SENALIZACION) {
    document.getElementById("row_tipo_cliente").style.display = "none";
  }
}

function lineaSeleccionada() {
  return param_division_comercial || division_comercial.value;
}

function tipoClienteSeleccionado() {
  return param_division_comercial == LINEA_SENALIZACION
    ? TIPO_CLIENTE_SENALIZACION
    : tipo_cliente.value;
}

function sinSeleccion(select) {
  return select.value == PLACEHOLDER || select.value == "" || select.value == null;
}

// Archivos elegidos en la sección de garantía (solo si está visible)
function archivosSeleccionados() {
  if (document.getElementById("seccion_garantia").style.display === "none") return [];
  return Array.from(document.querySelectorAll("#seccion_garantia input[type=file]"))
    .map((input) => input.files[0])
    .filter(Boolean);
}

/* ------------------------------------------------------------------------------------- */
/*                                       VALIDACIONES                                    */
/* ------------------------------------------------------------------------------------- */

function validar_email(email) {
  var regex = /^([a-zA-Z0-9_\.\-])+\@(([a-zA-Z0-9\-])+\.)+([a-zA-Z0-9]{2,4})+$/;
  return regex.test(email) ? true : false;
}

function validaciones() {
  /* Tipo de Cliente */
  if (param_division_comercial != LINEA_SENALIZACION && sinSeleccion(tipo_cliente)) {
    mostrarError("Seleccione el tipo de Cliente");
    return false;
  }

  /* Nombre del Usuario */
  if (nombre.value.trim() == "") {
    mostrarError("No se lleno el campo nombre");
    return false;
  }

  /* Correo del Usuario */
  if (!validar_email(correo.value.trim())) {
    mostrarError(
      "El correo es incorrecto. Se necesita la siguiente estructura: example@example.com",
    );
    return false;
  }

  /* Tipo de Identificación */
  if (sinSeleccion(ID)) {
    mostrarError("Seleccione un tipo de identificacion");
    return false;
  }

  /* Numero de Identificación */
  if (!/^[A-Za-z0-9.\-]{3,20}$/.test(NID.value.trim())) {
    mostrarError(
      "Ingrese un número de identificación válido (de 3 a 20 caracteres: letras, números, punto y guion)",
    );
    return false;
  }

  /* Telefono usuario */
  if (!/^(?=.{7,20}$)\+?[0-9 ()\-]+$/.test(telefono.value.trim())) {
    mostrarError(
      "Ingrese un teléfono válido (de 7 a 20 caracteres: números, espacios, paréntesis, guion y un + inicial)",
    );
    return false;
  }

  /* Departamento */
  if (sinSeleccion(departamento)) {
    mostrarError("Seleccione un departamento");
    return false;
  }

  /* Municipio */
  if (municipio.value.trim() == "") {
    mostrarError("Escriba un municipio");
    return false;
  }

  /* Dirección */
  if (direccion.value.trim() == "") {
    mostrarError("Escriba una dirección");
    return false;
  }

  /* Division Comercial */
  if (!param_division_comercial && sinSeleccion(division_comercial)) {
    mostrarError("Seleccione una división comercial");
    return false;
  }

  /* Clase de requerimiento */
  if (sinSeleccion(c_requerimiento)) {
    mostrarError("Seleccione un tipo de requerimiento");
    return false;
  }
  if (c_requerimiento.value == "Reclamo / Producto No Conforme") {
    if (lineaSeleccionada() == LINEA_SENALIZACION && sinSeleccion(equipos)) {
      mostrarError("Seleccione el producto que genera el reclamo");
      return false;
    }
    if (archivosSeleccionados().length === 0) {
      mostrarError("Por favor Seleccione un archivo de evidencia");
      return false;
    }
  }

  /*Detalle del requerimiento */
  const largoDetalle = detalle_requerimiento.value.trim().length;
  if (largoDetalle < 10 || largoDetalle > 4000) {
    mostrarError("Escriba el detalle de su requerimiento (entre 10 y 4.000 caracteres)");
    return false;
  }

  /* Correo del cliente final (opcional) */
  if (
    correo_cliente_final.value.trim() != "" &&
    !validar_email(correo_cliente_final.value.trim())
  ) {
    mostrarError("El correo del cliente final es incorrecto");
    return false;
  }

  /*Politica de tratamiento de Datos */
  if (!politica.checked) {
    mostrarError(
      "Debe aceptar la Política de Protección de Datos para radicar su solicitud",
    );
    return false;
  }
  return true;
}

/* Archivos adjuntos: límites del catálogo */

function validarArchivos(archivos) {
  const limites = catalogo && catalogo.adjuntos;
  if (!limites || archivos.length === 0) return true;
  const megas = (limites.tamanoMaximoBytes / 1048576).toLocaleString("es-CO");

  if (archivos.length > limites.maximoPorPqrs) {
    mostrarError("Puede adjuntar máximo " + limites.maximoPorPqrs + " archivos");
    return false;
  }
  for (const archivo of archivos) {
    if (!limites.tiposPermitidos.includes(archivo.type)) {
      mostrarError(
        "El tipo del archivo " + escaparHtml(archivo.name) + " no está permitido",
      );
      return false;
    }
    if (archivo.size === 0 || archivo.size > limites.tamanoMaximoBytes) {
      mostrarError(
        "El archivo " +
          escaparHtml(archivo.name) +
          " está vacío o supera el tamaño máximo de " +
          megas +
          " MB",
      );
      return false;
    }
  }
  return true;
}

/* ------------------------------------------------------------------------------------- */
/*                                       MENSAJES                                        */
/* ------------------------------------------------------------------------------------- */

function mostrarError(mensaje) {
  document.getElementById("headermensaje").style.background = "#ff3c37";
  document.getElementById("titulomensaje").innerHTML = "ERROR";
  document.getElementById("mensaje").innerHTML = mensaje;
}

function escaparHtml(texto) {
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

/* Errores de la API junto a cada campo */

function marcarError(elemento, mensaje) {
  elemento.classList.add("is-invalid");
  const feedback = document.createElement("div");
  feedback.className = "invalid-feedback";
  feedback.textContent = mensaje;
  elemento.parentNode.appendChild(feedback);
  elemento.addEventListener("input", limpiarError, { once: true });
  elemento.addEventListener("change", limpiarError, { once: true });
}

function limpiarError(event) {
  const elemento = event.target;
  elemento.classList.remove("is-invalid");
  elemento.parentNode
    .querySelectorAll(".invalid-feedback")
    .forEach((feedback) => feedback.remove());
}

function limpiarErrores() {
  form.querySelectorAll(".is-invalid").forEach((elemento) => {
    elemento.classList.remove("is-invalid");
  });
  form.querySelectorAll(".invalid-feedback").forEach((feedback) => {
    feedback.remove();
  });
}

/* ------------------------------------------------------------------------------------- */
/*                                 FUNCIONES ONCHANGE                                    */
/* ------------------------------------------------------------------------------------- */

function ticketOnchange(sel) {
  divGarantia = document.getElementById("seccion_garantia");
  const divEquipos = document.getElementById("divEquipos");
  const divisionComercial = document.getElementById("division_comercial");
  let info = "<span>" + sel.value + ": </span>";
  descripcionCategoria = {
    Petición:
      "La petición es una solicitud para que se realicen algún tipo de acción o simplemente solicitar cierta información.",
    Queja:
      "Es la inconformidad sobre algún proceso administrativo o comercial, área de la organización o persona.",
    Reclamo:
      "Inconformidad ocasionado por fallas en el Producto o la mala prestación de un servicio.",
    Solicitud:
      "Propuesta o recomendación del cliente para mejorar el servicio o producto.",
    Felicitación:
      "Comunicación positiva frente a los productos y/o servicios ofrecidos, también por la atención brindada por un colaborador.",
  };
  if (sel.value == "Reclamo / Producto No Conforme" && divisionComercial.value == "Señalización" ) {
    divEquipos.style.display = ""
  } else {
    divEquipos.style.display = "none"

  }
  if (sel.value == "Reclamo / Producto No Conforme" || sel.value == "Queja") {
    divGarantia.style.display = "";
    info += descripcionCategoria["Reclamo"];
    document.getElementById("helpCategoria").innerHTML = info;
  } else {
    divGarantia.style.display = "none";
    info += descripcionCategoria[sel.value];
    document.getElementById("helpCategoria").innerHTML = info;
  }
  document.getElementsByClassName("helpCategoria")[0].style.display = "";
}

function divisionOnchange (sel) {
  const divEquipos = document.getElementById("divEquipos");
  const divCategoria = document.getElementById("categoria_requerimiento");
  if (sel.value == "Señalización"  && divCategoria.value == "Reclamo / Producto No Conforme" ) {
    divEquipos.style.display = ""
  } else {
    divEquipos.style.display = "none"

  }

}

function equipoOnchange(seleccion) {
  divSerial = document.getElementById("serialEquipo");
  if (seleccion.value == "Accesorios" || seleccion.value == "Repuestos") {
    divSerial.style.display = "none";
  } else {
    divSerial.style.display = "";
  }
}

function cargando(texto = "Cargando...") {
  document.getElementById("headermensaje").style.background = "#4040ff";
  document.getElementById("titulomensaje").innerHTML = "Cargando";
  document.getElementById("mensaje").innerHTML =
    '<img src="https://acegif.com/wp-content/uploads/loading-25.gif" alt="Cargando" width="50px" height="50px"><span style="padding-left: 10px">' +
    escaparHtml(texto) +
    "</span>";
}

function tipoClienteOnchange(select) {
  const valor = select.value;

  const seccion = document.getElementById("seccion_cliente_final");
  const nombreFinal = document.getElementById("nombre_cliente_final");
  const docFinal = document.getElementById("documento_cliente_final");
  const correoFinal = document.getElementById("correo_cliente_final");

  const esTaller = (valor === "Taller de Servicio Autorizado");

  // Mostrar / ocultar
  seccion.style.display = esTaller ? "flex" : "none"; // o "block" si prefieres

  // Si NO es taller, limpia valores para no enviar basura
  if (!esTaller) {
    nombreFinal.value = "";
    docFinal.value = "";
    correoFinal.value = "";
  }

  nombreFinal.required = esTaller;
  docFinal.required = esTaller;
  correoFinal.required = esTaller;
}

