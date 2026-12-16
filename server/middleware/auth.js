import { supabaseAdmin } from '../services/supabase.js';

export async function requireAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid authorization token.' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ error: 'Authorization token is empty.' });
    }

    const { data: userData, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !userData?.user) {
      return res.status(401).json({ error: 'Invalid or expired session token.' });
    }

    const { data: adminRecord, error: adminError } = await supabaseAdmin
      .from('admin_users')
      .select('id, email, full_name, role, is_active')
      .eq('id', userData.user.id)
      .single();

    if (adminError || !adminRecord || !adminRecord.is_active) {
      return res.status(403).json({ error: 'Forbidden: Active admin privileges required.' });
    }

    req.admin = adminRecord;
    next();
  } catch (err) {
    console.error('[AuthMiddleware] Error:', err);
    return res.status(500).json({ error: 'Authentication verification failed.' });
  }
}
