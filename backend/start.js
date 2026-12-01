/* ============================================================================
   AMORA STUDIO · Lanzador del backend
   ============================================================================
   Elige automáticamente el modo:
   - Supabase: si SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY y DATABASE_URL están
     configurados y son reales.
   - Local SQLite: en cualquier otro caso (desarrollo sin credenciales).
   Se puede forzar con DB_MODE=supabase o DB_MODE=local en backend/.env
   ============================================================================ */

require('dotenv').config();

const modo = String(process.env.DB_MODE || 'auto').toLowerCase();

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const databaseUrl = process.env.DATABASE_URL || '';

const supabaseConfigurado =
  /^https:\/\/.+\.supabase\.co\/?$/.test(supabaseUrl) &&
  supabaseKey.length > 40 &&
  !supabaseKey.includes('coloca_tu_key') &&
  /^postgres(ql)?:\/\//.test(databaseUrl) &&
  !databaseUrl.includes('YOUR_PASSWORD');

if (modo === 'supabase' || (modo === 'auto' && supabaseConfigurado)) {
  console.log('🔗 AMORA STUDIO · Iniciando backend en modo SUPABASE');
  require('./server.js');
} else {
  if (modo === 'supabase') {
    console.error('❌ DB_MODE=supabase pero faltan credenciales válidas en backend/.env');
    console.error('   Revisa SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY y DATABASE_URL.');
    process.exit(1);
  }
  console.log('🧩 AMORA STUDIO · Iniciando backend en modo LOCAL (SQLite)');
  require('./server-local.js');
}
