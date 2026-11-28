// Configuración: copia la URL y la llave publishable de Supabase (Project Settings → API).
// La llave publishable es pública por diseño; la seguridad la dan las políticas RLS de schema.sql.
const HCE = { supabaseUrl: "https://lmugvgjgapgejhbiyszc.supabase.co", supabaseKey: "sb_publishable_XZ1_vrQt5eb57LC57hXlUw_O429Pejn", instagram: "hableconella.ca" };

const db = HCE.supabaseUrl ? supabase.createClient(HCE.supabaseUrl, HCE.supabaseKey) : null;

const fmtDia = d => new Date(d).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
const fmtHora = d => new Date(d).toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" });
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
