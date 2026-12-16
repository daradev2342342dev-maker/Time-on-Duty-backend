import { supabaseAdmin } from '../services/supabase.js';
import { logActivity } from '../services/auditLog.js';
import {
  sanitizeText,
  validateApplicationPayload,
  validateStatus,
} from '../validators/applicationValidator.js';

export async function createApplication(req, res) {
  try {
    const { isValid, errors, sanitized } = validateApplicationPayload(req.body);
    if (!isValid) {
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    // Prevent duplicate Applicant IDs when configured
    const allowDuplicate = process.env.ALLOW_DUPLICATE_APPLICANT_ID === 'true';
    if (!allowDuplicate) {
      const { data: existing } = await supabaseAdmin
        .from('applications')
        .select('id, application_number')
        .eq('applicant_id', sanitized.applicant_id)
        .maybeSingle();

      if (existing) {
        return res.status(409).json({
          error: `Applicant ID "${sanitized.applicant_id}" has already been registered (${existing.application_number}).`,
          details: { applicant_id: 'Duplicate Applicant ID is not allowed.' },
        });
      }
    }

    const { data: inserted, error: insertError } = await supabaseAdmin
      .from('applications')
      .insert({
        name: sanitized.name,
        applicant_id: sanitized.applicant_id,
        gender: sanitized.gender,
        additional_info: sanitized.additional_info,
        phone: sanitized.phone,
        email: sanitized.email,
        play_time: sanitized.play_time,
        status: 'PENDING',
      })
      .select()
      .single();

    if (insertError) {
      console.error('[Applications] Insert error:', insertError);
      return res.status(500).json({ error: 'Failed to save application to database.' });
    }

    // Save any custom dynamic form answers if provided
    if (Array.isArray(req.body.custom_answers) && req.body.custom_answers.length > 0) {
      const answersPayload = req.body.custom_answers.map((ans) => ({
        application_id: inserted.id,
        question_id: ans.question_id || null,
        question_label_snapshot: sanitizeText(ans.question_label || 'Custom Field', 200),
        answer_value: sanitizeText(String(ans.value ?? ''), 2000),
      }));

      await supabaseAdmin.from('application_answers').insert(answersPayload);
    }

    const customAnswersSummary = Array.isArray(req.body.custom_answers)
      ? req.body.custom_answers.reduce((acc, ans) => {
          const label = sanitizeText(ans.question_label || 'Custom Field', 200);
          acc[label] = sanitizeText(String(ans.value ?? ''), 500);
          return acc;
        }, {})
      : {};

    await logActivity({
      action: 'APPLICATION_SUBMITTED',
      targetType: 'application',
      targetId: inserted.id,
      details: {
        application_number: inserted.application_number,
        name: inserted.name,
        applicant_id: inserted.applicant_id,
        gender: inserted.gender,
        play_time: inserted.play_time,
        phone: inserted.phone,
        email: inserted.email,
        additional_info: inserted.additional_info,
        ...customAnswersSummary,
      },
    });

    return res.status(201).json({
      message: 'Application submitted successfully.',
      data: inserted,
    });
  } catch (err) {
    console.error('[Applications] createApplication error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
}

export async function listApplications(req, res) {
  try {
    const {
      search = '',
      gender = '',
      play_time = '',
      status = '',
      date = '',
      sort = 'newest',
      page = '1',
      limit = '15',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
    const from = (pageNum - 1) * limitNum;
    const to = from + limitNum - 1;

    let query = supabaseAdmin.from('applications').select('*', { count: 'exact' });

    if (search.trim()) {
      const term = search.trim();
      query = query.or(
        `name.ilike.%${term}%,applicant_id.ilike.%${term}%,application_number.ilike.%${term}%`
      );
    }
    if (gender) query = query.eq('gender', gender);
    if (play_time) query = query.eq('play_time', play_time);
    if (status) query = query.eq('status', status);
    if (date) query = query.eq('registration_date', date);

    query = query
      .order('created_at', { ascending: sort === 'oldest' })
      .range(from, to);

    const { data, count, error } = await query;
    if (error) {
      return res.status(500).json({ error: error.message });
    }

    return res.json({
      data: data || [],
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limitNum),
      },
    });
  } catch (err) {
    console.error('[Applications] listApplications error:', err);
    return res.status(500).json({ error: 'Failed to fetch applications.' });
  }
}

export async function getApplicationById(req, res) {
  try {
    const { id } = req.params;
    const { data: app, error } = await supabaseAdmin
      .from('applications')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !app) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    const { data: answers } = await supabaseAdmin
      .from('application_answers')
      .select('*')
      .eq('application_id', id);

    const { data: attendance } = await supabaseAdmin
      .from('attendance_records')
      .select('*')
      .eq('application_id', id)
      .order('created_at', { ascending: false });

    return res.json({
      data: {
        ...app,
        custom_answers: answers || [],
        attendance_records: attendance || [],
      },
    });
  } catch (err) {
    console.error('[Applications] getApplicationById error:', err);
    return res.status(500).json({ error: 'Failed to fetch application.' });
  }
}

export async function updateApplication(req, res) {
  try {
    const { id } = req.params;
    const { isValid, errors, sanitized } = validateApplicationPayload(req.body);
    if (!isValid) {
      return res.status(400).json({ error: 'Validation failed', details: errors });
    }

    const { data: updated, error } = await supabaseAdmin
      .from('applications')
      .update({
        name: sanitized.name,
        applicant_id: sanitized.applicant_id,
        gender: sanitized.gender,
        additional_info: sanitized.additional_info,
        phone: sanitized.phone,
        email: sanitized.email,
        play_time: sanitized.play_time,
      })
      .eq('id', id)
      .select()
      .single();

    if (error || !updated) {
      return res.status(404).json({ error: 'Application not found or update failed.' });
    }

    await logActivity({
      adminId: req.admin.id,
      adminEmail: req.admin.email,
      action: 'APPLICATION_UPDATED',
      targetType: 'application',
      targetId: id,
      details: { application_number: updated.application_number },
    });

    return res.json({ message: 'Application updated.', data: updated });
  } catch (err) {
    console.error('[Applications] updateApplication error:', err);
    return res.status(500).json({ error: 'Failed to update application.' });
  }
}

export async function updateApplicationStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!validateStatus(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    const { data: updated, error } = await supabaseAdmin
      .from('applications')
      .update({
        status,
        reviewed_by: req.admin.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error || !updated) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    await logActivity({
      adminId: req.admin.id,
      adminEmail: req.admin.email,
      action: `STATUS_CHANGED_TO_${status.replace(/\s+/g, '_')}`,
      targetType: 'application',
      targetId: id,
      details: {
        application_number: updated.application_number,
        new_status: status,
      },
    });

    return res.json({ message: `Status updated to ${status}.`, data: updated });
  } catch (err) {
    console.error('[Applications] updateApplicationStatus error:', err);
    return res.status(500).json({ error: 'Failed to update status.' });
  }
}

export async function deleteApplication(req, res) {
  try {
    const { id } = req.params;
    const { data: existing } = await supabaseAdmin
      .from('applications')
      .select('application_number, name')
      .eq('id', id)
      .single();

    if (!existing) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    const { error } = await supabaseAdmin.from('applications').delete().eq('id', id);
    if (error) {
      return res.status(500).json({ error: error.message });
    }

    await logActivity({
      adminId: req.admin.id,
      adminEmail: req.admin.email,
      action: 'APPLICATION_DELETED',
      targetType: 'application',
      targetId: id,
      details: existing,
    });

    return res.json({ message: 'Application deleted successfully.' });
  } catch (err) {
    console.error('[Applications] deleteApplication error:', err);
    return res.status(500).json({ error: 'Failed to delete application.' });
  }
}
