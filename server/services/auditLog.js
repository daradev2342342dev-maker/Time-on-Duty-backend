import { supabaseAdmin } from './supabase.js';
import { notifySystemActivity } from './telegram.js';

export async function logActivity({
  adminId = null,
  adminEmail = 'system',
  action,
  targetType,
  targetId = '',
  details = {},
}) {
  try {
    await supabaseAdmin.from('activity_logs').insert({
      admin_id: adminId,
      admin_email: adminEmail,
      action,
      target_type: targetType,
      target_id: String(targetId || ''),
      details,
    });
  } catch (err) {
    console.error('[AuditLog] Failed to write activity log:', err.message);
  }

  // Fire-and-forget Telegram notification for all system activity
  notifySystemActivity({ adminEmail, action, targetType, targetId, details }).catch((err) => {
    console.error('[AuditLog] Telegram notification error:', err.message);
  });
}
