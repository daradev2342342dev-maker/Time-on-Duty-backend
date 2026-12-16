import { supabaseAdmin } from '../services/supabase.js';

function getPhnomPenhTodayDDMMYYYY() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Phnom_Penh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(now);

  const day = parts.find((p) => p.type === 'day')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const year = parts.find((p) => p.type === 'year')?.value;
  return `${day}/${month}/${year}`;
}

export async function getDashboardStats(req, res) {
  try {
    const todayStr = getPhnomPenhTodayDDMMYYYY();

    const [
      totalRes,
      todayRes,
      pendingRes,
      approvedRes,
      rejectedRes,
      checkedInRes,
      recentRes,
    ] = await Promise.all([
      supabaseAdmin.from('applications').select('*', { count: 'exact', head: true }),
      supabaseAdmin
        .from('applications')
        .select('*', { count: 'exact', head: true })
        .eq('registration_date', todayStr),
      supabaseAdmin
        .from('applications')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'PENDING'),
      supabaseAdmin
        .from('applications')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'APPROVED'),
      supabaseAdmin
        .from('applications')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'REJECTED'),
      supabaseAdmin
        .from('attendance_records')
        .select('*', { count: 'exact', head: true })
        .not('check_in_time', 'is', null)
        .is('check_out_time', null),
      supabaseAdmin
        .from('applications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10),
    ]);

    return res.json({
      stats: {
        totalApplications: totalRes.count || 0,
        todaysApplications: todayRes.count || 0,
        pending: pendingRes.count || 0,
        approved: approvedRes.count || 0,
        rejected: rejectedRes.count || 0,
        checkedIn: checkedInRes.count || 0,
      },
      recentApplications: recentRes.data || [],
    });
  } catch (err) {
    console.error('[Dashboard] getDashboardStats error:', err);
    return res.status(500).json({ error: 'Failed to load dashboard statistics.' });
  }
}

export async function getActivityLogs(req, res) {
  try {
    const limit = Math.min(100, parseInt(req.query.limit || '50', 10));
    const { data, error } = await supabaseAdmin
      .from('activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ data: data || [] });
  } catch (err) {
    console.error('[Dashboard] getActivityLogs error:', err);
    return res.status(500).json({ error: 'Failed to load activity logs.' });
  }
}
