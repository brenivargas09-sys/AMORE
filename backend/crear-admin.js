/* ============================================================================
   AMORA STUDIO · Crear / promover administrador en Supabase
   ============================================================================
   Uso:
     npm run admin:crear
     npm run admin:crear -- correo@dominio.com "ContraseñaSegura123" "Nombre"

   Requiere en backend/.env:
     SUPABASE_URL
     SUPABASE_SERVICE_ROLE_KEY
   ============================================================================ */

require('dotenv').config();

const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const email = (process.argv[2] || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.argv[3] || process.env.ADMIN_PASSWORD || '';
const nombre = process.argv[4] || 'Administración AMORA STUDIO';

function salir(mensaje) {
  console.error(`❌ ${mensaje}`);
  process.exit(1);
}

if (!url || !serviceKey || !/^https:\/\/.+\.supabase\.co\/?$/.test(url)) {
  salir('Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY válidos en backend/.env');
}
if (!email || !password) {
  salir('Indica correo y contraseña: npm run admin:crear -- correo@dominio.com "Contraseña" "Nombre"');
}
if (password.length < 8) {
  salir('La contraseña debe tener al menos 8 caracteres');
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

(async () => {
  console.log('🔎 Buscando usuario en Supabase Auth…');

  const { data: lista, error: errorLista } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000
  });

  if (errorLista) salir(`No se pudo listar usuarios: ${errorLista.message}`);

  let usuario = (lista?.users || []).find((u) => String(u.email).toLowerCase() === email);

  if (usuario) {
    console.log('👤 El usuario ya existe en Auth. Actualizando contraseña…');
    const { data: actualizado, error: errorActualizar } = await supabase.auth.admin.updateUserById(
      usuario.id,
      { password, email_confirm: true, user_metadata: { full_name: nombre } }
    );
    if (errorActualizar) salir(`No se pudo actualizar el usuario: ${errorActualizar.message}`);
    usuario = actualizado.user;
  } else {
    console.log('👤 Creando usuario en Auth…');
    const { data: creado, error: errorCrear } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: nombre }
    });
    if (errorCrear) salir(`No se pudo crear el usuario: ${errorCrear.message}`);
    usuario = creado.user;
  }

  console.log('🛡️  Asignando rol admin en profiles…');
  const { error: errorPerfil } = await supabase
    .from('profiles')
    .upsert({
      id: usuario.id,
      email,
      full_name: nombre,
      role: 'admin',
      updated_at: new Date().toISOString()
    }, { onConflict: 'id' });

  if (errorPerfil) salir(`No se pudo actualizar el perfil: ${errorPerfil.message}`);

  console.log('============================================================');
  console.log('✅ Administrador listo');
  console.log(`   Correo: ${email}`);
  console.log(`   ID:     ${usuario.id}`);
  console.log('   Entra en: http://localhost/AMORE/login.html');
  console.log('============================================================');
})();
