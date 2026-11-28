// Configuración: copia la URL y la llave publishable de Supabase (Project Settings → API).
// La llave publishable es pública por diseño; la seguridad la dan las políticas RLS de schema.sql.
const HCE = { supabaseUrl: "https://lmugvgjgapgejhbiyszc.supabase.co", supabaseKey: "sb_publishable_XZ1_vrQt5eb57LC57hXlUw_O429Pejn", instagram: "hableconella.ca" };

const db = HCE.supabaseUrl ? supabase.createClient(HCE.supabaseUrl, HCE.supabaseKey) : null;

const fmtDia = d => new Date(d).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
const fmtHora = d => new Date(d).toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" });
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// Tarjeta de la cartelera; el panel la usa también como vista previa.
function tarjeta(f) {
  const cancelada = f.estado === "cancelada", pasada = new Date(f.fecha) < new Date();
  return `<article class="funcion ${cancelada ? "cancelada-card" : pasada ? "pasada-card" : ""}">
    <div class="poster ${f.poster_url ? "" : "vacio"}" style="${f.poster_url ? `background-image:url('${encodeURI(f.poster_url)}')` : ""}">${f.poster_url ? "" : esc(f.pelicula)}</div>
    <div class="info">
      ${cancelada ? `<span class="etiqueta cancelada">Cancelada</span>` : pasada ? `<span class="etiqueta pasada">Función pasada</span>` : f.aviso ? `<span class="etiqueta aviso">${esc(f.aviso)}</span>` : ""}
      <h3>${esc(f.pelicula)}</h3>
      ${f.detalle ? `<div class="detalle">${esc(f.detalle)}</div>` : ""}
      <div class="dia">${esc(fmtDia(f.fecha))}</div>
      <div class="hora">${fmtHora(f.fecha)}</div>
      ${cancelada || pasada ? "" : `<button onclick="abrir('${f.id}')">Reservar</button>`}
    </div></article>`;
}
