import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Error: Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env first.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const ADMIN_EMAIL = 'cyberfoxtopupkh@gmail.com';
const ADMIN_PASSWORD = 'cyberfoxtopupkh';

async function seedSuperAdmin() {
  console.log(`Creating Super Admin: ${ADMIN_EMAIL}...`);

  const { data: userData, error: createError } = await supabase.auth.admin.createUser({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    email_confirm: true,
  });

  if (createError && !createError.message.includes('already been registered')) {
    console.error('Failed to create auth user:', createError.message);
    process.exit(1);
  }

  let userId = userData?.user?.id;
  if (!userId) {
    const { data: listData } = await supabase.auth.admin.listUsers();
    const existing = listData?.users?.find((u) => u.email === ADMIN_EMAIL);
    userId = existing?.id;
  }

  if (!userId) {
    console.error('Could not resolve user ID.');
    process.exit(1);
  }

  const { error: upsertError } = await supabase.from('admin_users').upsert({
    id: userId,
    email: ADMIN_EMAIL,
    full_name: 'Super Admin',
    role: 'super_admin',
    is_active: true,
  });

  if (upsertError) {
    console.error('Failed to insert into admin_users:', upsertError.message);
    process.exit(1);
  }

  console.log(`Super Admin ready! Login with ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
}

seedSuperAdmin();
