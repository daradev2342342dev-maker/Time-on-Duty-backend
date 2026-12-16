import { supabaseAdmin } from '../services/supabase.js';

export async function getReports(req, res) {
  try {
    const { period = 'daily' } = req.query; // daily | weekly | monthly
    const now = new Date();
    const startDate = new Date(now);

    if (period === 'daily') {
      startDate.setHours(0, 0, 0, 0);
    } else if (period === 'weekly') {
      startDate.setDate(now.getDate() - 7);
    } else if (period === 'monthly') {
      startDate.setMonth(now.getMonth() - 1);
    }

    const { data, error } = await supabaseAdmin
      .from('applications')
      .select('*')
      .gte('created_at', startDate.toISOString())
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ error: error.message });

    const summary = {
      total: data.length,
      pending: data.filter((a) => a.status === 'PENDING').length,
      approved: data.filter((a) => a.status === 'APPROVED').length,
      rejected: data.filter((a) => a.status === 'REJECTED').length,
      underReview: data.filter((a) => a.status === 'UNDER REVIEW').length,
    };

    return res.json({ period, summary, data });
  } catch (err) {
    console.error('[Reports] getReports error:', err);
    return res.status(500).json({ error: 'Failed to generate report.' });
  }
}
