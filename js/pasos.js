/* ------------------------------------------------------------------------------------- */
/*                                       PASO A PASO                                     */
/* ------------------------------------------------------------------------------------- */
/*
  Igual que en Zona Clientes (js/interfaz.js): cada .paso del formulario es un paso y
  el último agrupa el requerimiento, la autorización y el envío. "Siguiente" revisa
  sólo las reglas del paso actual (reglas() en validaciones.js); el envío revisa todo.
*/

let pasoIndice = 0;

function pasos() {
  return Array.from(document.querySelectorAll("#formulario .paso"));
}

/** Índice del paso que contiene el elemento, o -1. */
function pasoDeCampo(elemento) {
  const paso = elemento && elemento.closest(".paso");
  return paso ? pasos().indexOf(paso) : -1;
}

function tituloDePaso(paso) {
  return paso.dataset.titulo || paso.querySelector("legend").textContent.replace(/^\d+/, "").trim();
}

function pintarIndicadorPasos(lista) {
  const indicador = document.getElementById("pasosLista");
  indicador.innerHTML = "";
  lista.forEach(function (paso, i) {
    const item = document.createElement("li");
    item.className =
      "pasos-item" + (i === pasoIndice ? " pasos-item--actual" : i < pasoIndice ? " pasos-item--hecho" : "");
    if (i === pasoIndice) item.setAttribute("aria-current", "step");
    const numero = document.createElement("span");
    numero.className = "pasos-item-numero";
    numero.textContent = "Paso " + (i + 1);
    const nombrePaso = document.createElement("span");
    nombrePaso.className = "pasos-item-nombre";
    nombrePaso.textContent = tituloDePaso(paso);
    item.appendChild(numero);
    item.appendChild(nombrePaso);
    indicador.appendChild(item);
  });
}

function irAPaso(indice, enfocarPaso) {
  const lista = pasos();
  pasoIndice = Math.max(0, Math.min(indice, lista.length - 1));
  lista.forEach(function (paso, i) {
    paso.hidden = i !== pasoIndice;
  });
  const ultimo = pasoIndice === lista.length - 1;
  document.getElementById("pasoAnterior").hidden = pasoIndice === 0;
  document.getElementById("pasoSiguiente").hidden = ultimo;
  document.getElementById("boton").hidden = !ultimo;
  const paso = lista[pasoIndice];
  document.getElementById("pasoActual").textContent =
    "Paso " + (pasoIndice + 1) + " de " + lista.length + ": " + tituloDePaso(paso);
  pintarIndicadorPasos(lista);
  // La botonera va al final de la última tarjeta visible del paso
  const tarjetas = Array.from(
    paso.matches("fieldset") ? [paso] : paso.querySelectorAll("fieldset.seccion"),
  ).filter((tarjeta) => tarjeta.style.display !== "none");
  tarjetas[tarjetas.length - 1].appendChild(document.querySelector(".pasos-nav"));
  if (enfocarPaso) {
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" });
    paso.focus({ preventScroll: true });
  }
}

/** Revisa el paso actual; si algo falta, lo marca junto al campo y lo enfoca. */
function pasoValido() {
  limpiarErrores();
  const problema = primerProblema((regla) => pasoDeCampo(regla.campo) === pasoIndice);
  if (!problema) return true;
  marcarError(problema.campo, problema.mensaje);
  problema.campo.focus();
  return false;
}

function irAlSiguientePaso() {
  if (!pasoValido()) return;
  irAPaso(pasoIndice + 1, true);
}

function irAlPasoAnterior() {
  limpiarErrores();
  irAPaso(pasoIndice - 1, true);
}

/*
  Sin onclick en el HTML: dentro del <form>, el nombre "pasoSiguiente" de un onclick
  apunta al botón con ese id, no a una función.
*/
pasos().forEach(function (paso) {
  paso.tabIndex = -1;
});
document.getElementById("pasoSiguiente").addEventListener("click", irAlSiguientePaso);
document.getElementById("pasoAnterior").addEventListener("click", irAlPasoAnterior);
// Enter en un campo antes del último paso pasa al siguiente en vez de enviar el formulario
document.getElementById("formulario").addEventListener("keydown", function (event) {
  if (event.key !== "Enter" || event.target.tagName !== "INPUT") return;
  if (pasoIndice === pasos().length - 1) return;
  event.preventDefault();
  irAlSiguientePaso();
});
irAPaso(0, false);
