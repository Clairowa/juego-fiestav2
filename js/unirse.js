// El formulario vive sobre el menú o el catálogo. Firebase solo se pide al confirmar.
import { el } from "./dom.js?v=19.8.1";
import { normalizarCodigo } from "./codigo-sala.js?v=19.8.1";
import { ir, panelDePantalla } from "./navigation.js?v=19.8.1";

export function entradaSala(contexto, alCerrar) {
  return panelDePantalla(contexto, (cerrar, { codigo = "", auto = false } = {}) => {
    const salir = el("button", { type: "button", class: "cerrar-entrada", "aria-label": "Cerrar" }, "×");
    const entrada = el("input", {
      id: "codigo", type: "text", class: "codigo-entrada", autofocus: !auto, autocomplete: "off",
      autocapitalize: "characters", spellcheck: "false", enterkeyhint: "go", placeholder: "ABCD",
      "aria-label": "Código de la sala", "aria-describedby": "pista-codigo error-codigo",
    });
    entrada.value = normalizarCodigo(codigo);
    const error = el("p", { id: "error-codigo", role: "alert" });
    const entrar = el("button", { type: "submit", class: "btn" }, "Unirme", el("span", { "aria-hidden": "true" }, " →"));
    const form = el("form", {},
      el("header", {}, el("h2", { id: "titulo-entrada" }, "Unirme a una sala"), salir),
      el("p", { id: "pista-codigo" }, "Código de cuatro letras, sin I, L ni O."),
      entrada, error, entrar);
    const panel = el("dialog", { class: "entrada-sala", "aria-labelledby": "titulo-entrada" }, form);
    let cerrando = false;
    const vigente = () => !cerrando && panel.open && contexto.vigente();
    function cancelar() {
      if (!vigente()) return;
      cerrando = true;
      cerrar();
    }
    function limpiar() {
      error.textContent = "";
      entrada.removeAttribute("aria-invalid");
    }
    entrada.oninput = () => {
      const posicion = normalizarCodigo(entrada.value.slice(0, entrada.selectionStart)).length;
      entrada.value = normalizarCodigo(entrada.value);
      entrada.setSelectionRange(posicion, posicion);
      limpiar();
    };
    async function intentar() {
      if (!vigente() || entrar.disabled) return;
      limpiar();
      if (entrada.value.length !== 4) {
        error.textContent = "Completa las cuatro letras del código.";
        entrada.setAttribute("aria-invalid", "true");
        entrada.focus();
        return;
      }
      entrar.disabled = entrada.readOnly = true;
      entrar.firstChild.data = "Entrando…";
      let mensaje;
      try {
        const { entrarConCodigo } = await import("./lobby.js?v=19.8.1");
        if (!vigente()) return;
        mensaje = await entrarConCodigo(entrada.value, vigente);
      } catch {
        mensaje = "No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.";
      }
      if (!vigente()) return;
      if (!mensaje) return ir("lobby", { codigo: entrada.value }, { reemplazar: !!history.state?.panel });
      entrar.disabled = entrada.readOnly = false;
      entrar.firstChild.data = "Unirme";
      error.textContent = mensaje;
      entrada.setAttribute("aria-invalid", "true");
      entrada.focus();
      entrada.select();
    }
    form.onsubmit = e => { e.preventDefault(); intentar(); };
    salir.onclick = cancelar;
    panel.oncancel = e => { e.preventDefault(); cancelar(); };
    panel.onclick = e => { if (e.target === panel) cancelar(); };

    // En móviles el teclado puede reducir solo la parte visible de la pantalla.
    const vista = window.visualViewport;
    function ajustar() {
      if (!vista) return;
      panel.style.bottom = Math.max(0, window.innerHeight - vista.height - vista.offsetTop) + "px";
      panel.style.maxHeight = vista.height + "px";
    }
    document.body.append(panel);
    ajustar();
    vista?.addEventListener("resize", ajustar);
    vista?.addEventListener("scroll", ajustar);
    panel.showModal();
    if (auto && entrada.value.length === 4) intentar();
    return () => {
      vista?.removeEventListener("resize", ajustar);
      vista?.removeEventListener("scroll", ajustar);
      panel.close();
      panel.remove();
      alCerrar?.();
    };
  });
}
