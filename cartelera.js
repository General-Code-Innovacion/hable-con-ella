// Los ids con guion no son variables globales: se enlazan a mano.
const $ = id => document.getElementById(id);
const [r_titulo, r_cuando, r_error, form_reserva, r_listo, r_tel, r_nombre, r_mensaje, r_dm] =
  ["r-titulo", "r-cuando", "r-error", "form-reserva", "r-listo", "r-tel", "r-nombre", "r-mensaje", "r-dm"].map($);


const perfil = `https://www.instagram.com/${HCE.instagram}`;
ig.href = ig2.href = perfil; ig2.textContent = "@" + HCE.instagram;
anio.textContent = new Date().getFullYear();

// Sin Supabase configurado se muestra esta cartelera fija (la misma que siembra schema.sql).
const EJEMPLO = [
  ["The Fly", "David Cronenberg · USA · 1986 · 96 min", new Date(2026, 10, 5, 18, 30), "the-fly"],
  ["La bola negra", "Javier Ambrossi, Javier Calvo · España, Francia · 2026 · 159 min", new Date(2026, 10, 11, 18, 15), "la-bola-negra", "Función secreta"],
  ["Primetime", "Lance Oppenheim · USA · 2026 · 110 min", new Date(2026, 10, 11, 18, 15), "primetime"],
  ["Videodrome", "David Cronenberg · Canadá · 1983 · 88 min", new Date(2026, 10, 12, 18, 30), "videodrome"],
  ["Crash", "David Cronenberg · Canadá · 1996 · 100 min", new Date(2026, 10, 19, 18, 30), "crash"],
  ["eXistenZ", "David Cronenberg · Canadá · 1999 · 97 min", new Date(2026, 10, 26, 18, 30), "existenz"],
  ["Eyes Wide Shut", "Stanley Kubrick · Reino Unido · 1999 · 159 min", new Date(2027, 0, 14, 18, 30), "eyes-wide-shut"],
  ["Carol", "Todd Haynes · Reino Unido · 2015 · 118 min", new Date(2027, 0, 14, 18, 30), "carol"],
  ["Fargo", "Joel Coen · Reino Unido · 1996 · 98 min", new Date(2027, 0, 14, 18, 30), "fargo"],
].map(([pelicula, detalle, fecha, img, aviso], i) => ({ id: "e" + i, pelicula, detalle, fecha, poster_url: `img/${img}.jpg`, estado: "activa", aviso }));

let funciones = [], actual = null;

async function cargar() {
  if (db) {
    const desde = new Date(); desde.setHours(0, 0, 0, 0);
    const { data, error } = await db.from("funciones").select("*").gte("fecha", desde.toISOString()).order("fecha");
    if (error) return (cartelera.innerHTML = `<p class="error">No se pudo cargar la cartelera.</p>`);
    funciones = data;
  } else funciones = EJEMPLO;

  if (!funciones.length) return (cartelera.innerHTML = `<p class="nota">Pronto anunciaremos nuevas funciones.</p>`);
  cartelera.innerHTML = `<div class="grilla">${funciones.map(tarjeta).join("")}</div>`;
}

// Cuenta: con sesión, la reserva ya trae nombre y WhatsApp; los admins ven el enlace al panel.
let usuario = null, registro = false;
const [navCuenta, navPanel, c_error] = ["nav-cuenta", "nav-panel", "c-error"].map($);

function modoCuenta(reg) {
  registro = reg; $("c-registro").hidden = !reg; $("c-nombre").required = $("c-tel").required = reg;
  $("c-titulo").textContent = $("c-enviar").textContent = reg ? "Crear cuenta" : "Entrar";
  $("c-clave").autocomplete = reg ? "new-password" : "current-password";
  $("c-cambiar").textContent = reg ? "¿Ya tienes cuenta? Entra" : "¿No tienes cuenta? Regístrate";
  c_error.textContent = "";
}
$("c-cambiar").onclick = e => { e.preventDefault(); modoCuenta(!registro); };
navCuenta.onclick = e => { e.preventDefault(); if (usuario) return db.auth.signOut(); modoCuenta(false); cuenta.showModal(); };

$("form-cuenta").onsubmit = async e => {
  e.preventDefault();
  const email = $("c-correo").value.trim(), password = $("c-clave").value;
  if (!registro) {
    const { error } = await db.auth.signInWithPassword({ email, password });
    return error ? (c_error.textContent = "Correo o contraseña incorrectos.") : cuenta.close();
  }
  const whatsapp = $("c-tel").value.replace(/\D/g, "");
  if (whatsapp.length < 10 || whatsapp.length > 15) return (c_error.textContent = "Escribe tu WhatsApp a 10 dígitos.");
  const { data, error } = await db.auth.signUp({ email, password,
    options: { data: { nombre: $("c-nombre").value.trim(), whatsapp }, emailRedirectTo: location.origin + location.pathname } });
  if (error) return (c_error.textContent = /already/i.test(error.message) ? "Ese correo ya tiene cuenta: entra con él." : "No se pudo crear la cuenta: " + error.message);
  // Sin sesión = Supabase pide confirmar el correo antes de entrar.
  if (!data.session) return (c_error.textContent = "Te enviamos un correo para confirmar tu cuenta. Ábrelo y después entra.");
  cuenta.close();
};

if (db) db.auth.onAuthStateChange((_, sesion) => {
  usuario = sesion?.user || null;
  navCuenta.hidden = false; navCuenta.textContent = usuario ? "Salir" : "Entrar"; navPanel.hidden = true;
  // Llamar a Supabase dentro de este aviso puede trabarse: se difiere.
  if (usuario) setTimeout(async () => (navPanel.hidden = !(await db.rpc("es_admin")).data));
});

function abrir(id) {
  const m = usuario?.user_metadata;
  if (m) { r_nombre.value ||= m.nombre || ""; r_tel.value ||= m.whatsapp || ""; }
  actual = funciones.find(f => f.id === id);
  r_titulo.textContent = actual.pelicula;
  r_cuando.textContent = `${fmtDia(actual.fecha)} · ${fmtHora(actual.fecha)}`;
  r_error.textContent = ""; form_reserva.hidden = false; r_listo.hidden = true;
  reserva.showModal();
}

form_reserva.onsubmit = async e => {
  e.preventDefault();
  const whatsapp = r_tel.value.replace(/\D/g, "");
  if (whatsapp.length < 10 || whatsapp.length > 15) return (r_error.textContent = "Escribe tu número a 10 dígitos.");
  if (db) {
    const { error } = await db.from("reservas").insert({ funcion_id: actual.id, nombre: r_nombre.value.trim(), whatsapp });
    if (error) return (r_error.textContent = "No se pudo registrar. Intenta de nuevo.");
  }
  const mensaje = `Quiero reservar la función ${actual.pelicula}`;
  r_mensaje.textContent = `“${mensaje}”`;
  // Instagram no permite abrir el DM con texto: ig.me/m/ cae en el inicio de la app, el perfil sí abre bien.
  r_dm.href = perfil;
  r_dm.onclick = () => navigator.clipboard?.writeText(mensaje).catch(() => {});
  form_reserva.hidden = true; r_listo.hidden = false;
};

cargar();
