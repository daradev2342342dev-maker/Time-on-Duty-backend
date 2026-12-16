import { supabaseAdmin } from '../services/supabase.js';
import { logActivity } from '../services/auditLog.js';

export async function listAttendance(req, res) {
  try {
    const { data, error } = await supabaseAdmin
      .from('attendance_records')
      .select(`
        *,
        applications (
          id,
          application_number,
          name,
          applicant_id,
          gender,
          status
        )
      `)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ data: data || [] });
  } catch (err) {
    console.error('[Attendance] listAttendance error:', err);
    return res.status(500).json({ error: 'Failed to fetch attendance records.' });
  }
}

export async function checkIn(req, res) {
  try {
    const { application_id, notes = '' } = req.body;
    if (!application_id) {
      return res.status(400).json({ error: 'application_id is required.' });
    }

    // Prevent invalid duplicate check-ins (active session without check_out_time)
    const { data: activeSession } = await supabaseAdmin
      .from('attendance_records')
      .select('id')
      .eq('application_id', application_id)
      .not('check_in_time', 'is', null)
      .is('check_out_time', null)
      .maybeSingle();

    if (activeSession) {
      return res.status(409).json({
        error: 'Applicant is already checked in. Please check out first.',
      });
    }

    const now = new Date().toISOString();
    const { data: record, error } = await supabaseAdmin
      .from('attendance_records')
      .insert({
        application_id,
        check_in_time: now,
        notes,
        recorded_by: req.admin.id,
      })
      .select(`*, applications(id, application_number, name, applicant_id)`)
      .single();

    if (error) return res.status(500).json({ error: error.message });

    await logActivity({
      adminId: req.admin.id,
      adminEmail: req.admin.email,
      action: 'ATTENDANCE_CHECK_IN',
      targetType: 'attendance',
      targetId: record.id,
      details: { application_id },
    });

    return res.status(201).json({ message: 'Checked in successfully.', data: record });
  } catch (err) {
    console.error('[Attendance] checkIn error:', err);
    return res.status(500).json({ error: 'Check-in failed.' });
  }
}

export async function checkOut(req, res) {
  try {
    const { application_id, attendance_id } = req.body;

    let query = supabaseAdmin
      .from('attendance_records')
      .select('*')
      .not('check_in_time', 'is', null)
      .is('check_out_time', null);

    if (attendance_id) {
      query = query.eq('id', attendance_id);
    } else if (application_id) {
      query = query.eq('application_id', application_id);
    } else {
      return res.status(400).json({ error: 'application_id or attendance_id is required.' });
    }

    const { data: activeRecord } = await query.maybeSingle();
    if (!activeRecord) {
      return res.status(404).json({
        error: 'No active check-in found to check out.',
      });
    }

    const now = new Date();
    const checkInDate = new Date(activeRecord.check_in_time);
    const durationMinutes = Math.max(
      0,
      Math.round((now.getTime() - checkInDate.getTime()) / 60000)
    );

    const { data: updated, error } = await supabaseAdmin
      .from('attendance_records')
      .update({
        check_out_time: now.toISOString(),
        duration_minutes: durationMinutes,
        updated_at: now.toISOString(),
      })
      .eq('id', activeRecord.id)
      .select(`*, applications(id, application_number, name, applicant_id)`)
      .single();

    if (error) return res.status(500).json({ error: error.message });

    await logActivity({
      adminId: req.admin.id,
      adminEmail: req.admin.email,
      action: 'ATTENDANCE_CHECK_OUT',
      targetType: 'attendance',
      targetId: updated.id,
      details: { duration_minutes: durationMinutes },
    });

    return res.json({ message: 'Checked out successfully.', data: updated });
  } catch (err) {
    console.error('[Attendance] checkOut error:', err);
    return res.status(500).json({ error: 'Check-out failed.' });
  }
}

export async function updateInterviewTime(req, res) {
  try {
    const { id } = req.params;
    const { action } = req.body; // 'start' | 'end'
    const now = new Date().toISOString();

    const updatePayload =
      action === 'start'
        ? { interview_start_time: now, updated_at: now }
        : { interview_end_time: now, updated_at: now };

    const { data: updated, error } = await supabaseAdmin
      .from('attendance_records')
      .update(updatePayload)
      .eq('id', id)
      .select(`*, applications(id, application_number, name, applicant_id)`)
      .single();

    if (error || !updated) {
      return res.status(404).json({ error: 'Attendance record not found.' });
    }

    await logActivity({
      adminId: req.admin.id,
      adminEmail: req.admin.email,
      action: action === 'start' ? 'INTERVIEW_STARTED' : 'INTERVIEW_ENDED',
      targetType: 'attendance',
      targetId: id,
    });

    return res.json({ message: `Interview ${action}ed.`, data: updated });
  } catch (err) {
    console.error('[Attendance] updateInterviewTime error:', err);
    return res.status(500).json({ error: 'Failed to update interview time.' });
  }
}
