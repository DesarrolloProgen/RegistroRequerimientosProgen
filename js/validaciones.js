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
// Dirección de México (tipo de cliente Tierragro)
const estado_mx = document.getElementById("estado_mx");
const municipio_mx = document.getElementById("municipio_mx");
const colonia_mx = document.getElementById("colonia_mx");
const cp_mx = document.getElementById("cp_mx");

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

// Tierragro (TIERRAGRO S.A. de C.V.) radica desde México: dirección de México y sus documentos.
// Conecta lo acepta en cualquier línea (TIPO_CLIENTE_TIERRAGRO en pqrs.catalog.ts).
const TIPO_CLIENTE_TIERRAGRO = "Tierragro";
const PAIS_TIERRAGRO = "México";
// Iguales a DOCUMENTOS_POR_PAIS["México"] de Conecta
const DOCUMENTOS_MEXICO = ["RFC", "CURP", "Pasaporte"];
const RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/i;
const CURP = /^[A-Z][AEIOUX][A-Z]{2}\d{6}[HMX][A-Z]{5}[A-Z\d]\d$/i;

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

function esTierragro() {
  return tipoClienteSeleccionado() === TIPO_CLIENTE_TIERRAGRO;
}

// Tipos de identificación: los de México para Tierragro; si no, los del catálogo
function documentosIdentificacion() {
  if (esTierragro()) return DOCUMENTOS_MEXICO;
  return (catalogo && catalogo.opciones.tipoIdentificacion) || [];
}

// RFC y CURP van en mayúsculas
function numeroIdentificacion() {
  const numero = NID.value.trim();
  return esTierragro() ? numero.toUpperCase() : numero;
}

// Lo que va en "direccion" de Conecta: en México, la calle con la colonia y el código postal
function direccionParaConecta() {
  const calle = direccion.value.trim();
  if (!esTierragro()) return calle;
  return calle + ", Col. " + colonia_mx.value.trim() + ", C.P. " + cp_mx.value.trim();
}

// Llena un select conservando la opción elegida si sigue en la lista
function llenarSelect(select, valores) {
  const actual = select.value;
  select.innerHTML = "";
  const placeholder = document.createElement("option");
  placeholder.textContent = PLACEHOLDER;
  placeholder.disabled = true;
  placeholder.defaultSelected = true;
  placeholder.selected = true;
  select.appendChild(placeholder);
  for (const valor of valores) {
    const option = document.createElement("option");
    option.value = valor;
    option.textContent = valor;
    select.appendChild(option);
  }
  if (valores.includes(actual)) select.value = actual;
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

function esTaller() {
  return tipoClienteSeleccionado() === "Taller de Servicio Autorizado";
}

function esReclamo() {
  return c_requerimiento.value == "Reclamo / Producto No Conforme";
}

/*
  Reglas del formulario en el orden en que aparecen los campos. Cada una dice qué campo
  se marca, si aplica (aplica) y si está bien (ok). "Siguiente" revisa sólo las del paso
  actual (pasos.js); el envío las revisa todas.
*/
function reglas() {
  return [
    {
      campo: tipo_cliente,
      aplica: () => param_division_comercial != LINEA_SENALIZACION,
      ok: () => !sinSeleccion(tipo_cliente),
      mensaje: "Seleccione el tipo de cliente",
    },
    {
      campo: nombre,
      ok: () => nombre.value.trim() != "",
      mensaje: "Escriba su nombre completo",
    },
    {
      campo: correo,
      ok: () => validar_email(correo.value.trim()),
      mensaje: "El correo es incorrecto. Se necesita la siguiente estructura: example@example.com",
    },
    {
      campo: telefono,
      ok: () => /^(?=.{7,20}$)\+?[0-9 ()\-]+$/.test(telefono.value.trim()),
      mensaje:
        "Ingrese un teléfono válido (de 7 a 20 caracteres: números, espacios, paréntesis, guion y un + inicial)",
    },
    {
      campo: ID,
      ok: () => !sinSeleccion(ID),
      mensaje: "Seleccione un tipo de identificación",
    },
    {
      campo: NID,
      ok: () => /^[A-Za-z0-9.\-]{3,20}$/.test(NID.value.trim()),
      mensaje:
        "Ingrese un número de identificación válido (de 3 a 20 caracteres: letras, números, punto y guion)",
    },
    {
      campo: NID,
      aplica: () => esTierragro() && ID.value === "RFC",
      ok: () => RFC.test(NID.value.trim()),
      mensaje: "El RFC no es válido: 12 o 13 caracteres, como XAXX010101000",
    },
    {
      campo: NID,
      aplica: () => esTierragro() && ID.value === "CURP",
      ok: () => CURP.test(NID.value.trim()),
      mensaje: "La CURP no es válida: 18 caracteres, como GODE561231HDFRRN09",
    },
    {
      campo: nombre_cliente_final,
      aplica: esTaller,
      ok: () => nombre_cliente_final.value.trim() != "",
      mensaje: "Escriba el nombre del cliente final",
    },
    {
      campo: documento_cliente_final,
      aplica: esTaller,
      ok: () => documento_cliente_final.value.trim() != "",
      mensaje: "Escriba el número de documento del cliente final",
    },
    {
      campo: correo_cliente_final,
      aplica: esTaller,
      ok: () => validar_email(correo_cliente_final.value.trim()),
      mensaje: "El correo del cliente final es incorrecto",
    },
    {
      campo: departamento,
      aplica: () => !esTierragro(),
      ok: () => !sinSeleccion(departamento),
      mensaje: "Seleccione un departamento",
    },
    {
      campo: municipio,
      aplica: () => !esTierragro(),
      ok: () => !sinSeleccion(municipio),
      mensaje: "Seleccione un municipio",
    },
    {
      campo: estado_mx,
      aplica: esTierragro,
      ok: () => !sinSeleccion(estado_mx),
      mensaje: "Seleccione un estado",
    },
    {
      campo: municipio_mx,
      aplica: esTierragro,
      ok: () => !sinSeleccion(municipio_mx),
      mensaje: "Seleccione un municipio o alcaldía",
    },
    {
      campo: colonia_mx,
      aplica: esTierragro,
      ok: () => colonia_mx.value.trim() != "",
      mensaje: "Escriba la colonia",
    },
    {
      campo: cp_mx,
      aplica: esTierragro,
      ok: () => /^\d{5}$/.test(cp_mx.value.trim()),
      mensaje: "El código postal debe tener 5 dígitos",
    },
    {
      campo: direccion,
      ok: () => direccion.value.trim() != "",
      mensaje: esTierragro() ? "Escriba la calle y el número" : "Escriba una dirección",
    },
    {
      // Conecta guarda hasta 300 caracteres en "direccion"
      campo: direccion,
      aplica: esTierragro,
      ok: () => direccionParaConecta().length <= 300,
      mensaje: "La dirección es muy larga: acorte la calle o la colonia",
    },
    {
      campo: division_comercial,
      aplica: () => !param_division_comercial,
      ok: () => !sinSeleccion(division_comercial),
      mensaje: "Seleccione una división comercial",
    },
    {
      campo: c_requerimiento,
      ok: () => !sinSeleccion(c_requerimiento),
      mensaje: "Seleccione la categoría del requerimiento",
    },
    {
      campo: equipos,
      aplica: () => esReclamo() && lineaSeleccionada() == LINEA_SENALIZACION,
      ok: () => !sinSeleccion(equipos),
      mensaje: "Seleccione el producto que genera el reclamo",
    },
    {
      campo: document.getElementById("customFile1"),
      aplica: esReclamo,
      ok: () => archivosSeleccionados().length > 0,
      mensaje: "Por favor seleccione un archivo de evidencia",
    },
    {
      campo: detalle_requerimiento,
      ok: () => {
        const largo = detalle_requerimiento.value.trim().length;
        return largo >= 10 && largo <= 4000;
      },
      mensaje: "Escriba el detalle de su requerimiento (entre 10 y 4.000 caracteres)",
    },
    {
      campo: politica,
      ok: () => politica.checked,
      mensaje: "Debe aceptar la Política de Protección de Datos para radicar su solicitud",
    },
  ];
}

/** Primera regla que no se cumple; con `filtro`, sólo entre las reglas que lo pasan. */
function primerProblema(filtro) {
  return (
    reglas().find(
      (regla) => (!regla.aplica || regla.aplica()) && (!filtro || filtro(regla)) && !regla.ok(),
    ) || null
  );
}

/* Al enviar: todo el formulario. Muestra el error en el modal, marca el campo y va a su paso. */
function validaciones() {
  const problema = primerProblema();
  if (!problema) return true;
  mostrarError(problema.mensaje);
  marcarError(problema.campo, problema.mensaje);
  const paso = pasoDeCampo(problema.campo);
  if (paso >= 0 && paso !== pasoIndice) irAPaso(paso, false);
  return false;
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

// Color del encabezado del modal: "exito", "error" o "cargando" (styles/styles.css)
function estadoMensaje(estado) {
  document.getElementById("headermensaje").className =
    "modal-header modal-estado modal-estado--" + estado;
}

function mostrarError(mensaje) {
  estadoMensaje("error");
  document.getElementById("titulomensaje").innerHTML = "Revise su solicitud";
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
  elemento.setAttribute("aria-invalid", "true");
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
  elemento.removeAttribute("aria-invalid");
  elemento.parentNode
    .querySelectorAll(".invalid-feedback")
    .forEach((feedback) => feedback.remove());
}

function limpiarErrores() {
  form.querySelectorAll(".is-invalid").forEach((elemento) => {
    elemento.classList.remove("is-invalid");
    elemento.removeAttribute("aria-invalid");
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
  estadoMensaje("cargando");
  document.getElementById("titulomensaje").innerHTML = "Enviando";
  document.getElementById("mensaje").innerHTML =
    '<div class="mensaje-cargando"><span class="giro" aria-hidden="true"></span><span>' +
    escaparHtml(texto) +
    "</span></div>";
}

/* Municipio: la lista del departamento (Colombia) o del estado (México) elegido */
function llenarMunicipios(lugar, select, lista, textoSinLugar) {
  if (!sinSeleccion(lugar) && lista.length === 0) {
    console.error("No hay municipios para:", lugar.value);
  }
  const anterior = select.value;
  select.innerHTML = "";
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.disabled = true;
  placeholder.selected = true;
  placeholder.textContent = lista.length > 0 ? PLACEHOLDER : textoSinLugar;
  select.appendChild(placeholder);
  for (const nombre of lista) {
    const option = document.createElement("option");
    option.value = nombre;
    option.textContent = nombre;
    select.appendChild(option);
  }
  select.disabled = lista.length === 0;
  // Un lugar con un solo municipio (Bogotá D.C.) lo deja elegido
  if (lista.length === 1) select.value = lista[0];
  else if (lista.includes(anterior)) select.value = anterior;
}

function departamentoOnchange(select) {
  llenarMunicipios(
    select,
    municipio,
    MUNICIPIOS_POR_DEPARTAMENTO[select.value] || [],
    "Primero elija el departamento",
  );
}

function estadoOnchange(select) {
  llenarMunicipios(select, municipio_mx, MUNICIPIOS_POR_ESTADO[select.value] || [], "Primero elija el estado");
}

// Los 32 estados de México (js/municipios-mexico.js)
llenarSelect(estado_mx, Object.keys(MUNICIPIOS_POR_ESTADO));

/* Tierragro: dirección de México y documentos de México; los demás, de Colombia */
function cambiarPaisDireccion() {
  const mexico = esTierragro();
  document.getElementById("direccion_colombia").style.display = mexico ? "none" : "";
  document.getElementById("direccion_mexico").style.display = mexico ? "" : "none";
  document.getElementById("ayudaDireccionMexico").style.display = mexico ? "" : "none";
  document.getElementById("etiquetaDireccion").textContent = mexico ? "Calle y número" : "Dirección";
  // Conserva el documento elegido si sigue en la lista nueva
  llenarSelect(ID, documentosIdentificacion());
  if (!mexico) {
    estado_mx.value = PLACEHOLDER;
    estadoOnchange(estado_mx);
    colonia_mx.value = "";
    cp_mx.value = "";
  }
}

function tipoClienteOnchange(select) {
  const valor = select.value;

  const seccion = document.getElementById("seccion_cliente_final");
  const nombreFinal = document.getElementById("nombre_cliente_final");
  const docFinal = document.getElementById("documento_cliente_final");
  const correoFinal = document.getElementById("correo_cliente_final");

  const esTaller = (valor === "Taller de Servicio Autorizado");

  // Mostrar / ocultar
  seccion.style.display = esTaller ? "" : "none";

  // Si NO es taller, limpia valores para no enviar basura
  if (!esTaller) {
    nombreFinal.value = "";
    docFinal.value = "";
    correoFinal.value = "";
  }

  cambiarPaisDireccion();
}

