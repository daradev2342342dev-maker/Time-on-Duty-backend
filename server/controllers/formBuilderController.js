import { supabaseAdmin } from '../services/supabase.js';
import { logActivity } from '../services/auditLog.js';

export async function getPublicFormQuestions(req, res) {
  try {
    const { data: questions, error } = await supabaseAdmin
      .from('form_questions')
      .select(`*, form_options(*)`)
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error) return res.status(500).json({ error: error.message });

    const formatted = (questions || []).map((q) => ({
      ...q,
      form_options: (q.form_options || [])
        .filter((o) => o.is_active)
        .sort((a, b) => a.sort_order - b.sort_order),
    }));

    return res.json({ data: formatted });
  } catch (err) {
    console.error('[FormBuilder] getPublicFormQuestions error:', err);
    return res.status(500).json({ error: 'Failed to load form questions.' });
  }
}

export async function getAllFormQuestions(req, res) {
  try {
    const { data: questions, error } = await supabaseAdmin
      .from('form_questions')
      .select(`*, form_options(*)`)
      .order('sort_order', { ascending: true });

    if (error) return res.status(500).json({ error: error.message });

    const formatted = (questions || []).map((q) => ({
      ...q,
      form_options: (q.form_options || []).sort((a, b) => a.sort_order - b.sort_order),
    }));

    return res.json({ data: formatted });
  } catch (err) {
    console.error('[FormBuilder] getAllFormQuestions error:', err);
    return res.status(500).json({ error: 'Failed to load form questions.' });
  }
}

export async function createFormQuestion(req, res) {
  try {
    const {
      label_en,
      label_km = '',
      field_type = 'text',
      placeholder_en = '',
      placeholder_km = '',
      is_required = false,
      sort_order = 99,
      options = [],
    } = req.body;

    if (!label_en) {
      return res.status(400).json({ error: 'label_en is required.' });
    }

    const question_key = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const { data: question, error } = await supabaseAdmin
      .from('form_questions')
      .insert({
        question_key,
        label_en,
        label_km,
        field_type,
        placeholder_en,
        placeholder_km,
        is_required,
        sort_order,
        is_active: true,
        is_system: false,
      })
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    if (Array.isArray(options) && options.length > 0) {
      const optionRows = options.map((opt, idx) => ({
        question_id: question.id,
        label_en: opt.label_en || opt.value,
        label_km: opt.label_km || '',
        value: opt.value || opt.label_en,
        sort_order: idx + 1,
        is_active: true,
      }));
      await supabaseAdmin.from('form_options').insert(optionRows);
    }

    await logActivity({
      adminId: req.admin.id,
      adminEmail: req.admin.email,
      action: 'FORM_QUESTION_CREATED',
      targetType: 'form_question',
      targetId: question.id,
      details: { label_en, field_type },
    });

    return res.status(201).json({ data: question });
  } catch (err) {
    console.error('[FormBuilder] createFormQuestion error:', err);
    return res.status(500).json({ error: 'Failed to create question.' });
  }
}

export async function updateFormQuestion(req, res) {
  try {
    const { id } = req.params;
    const { label_en, label_km, field_type, is_required, sort_order, is_active, options } =
      req.body;

    const { data: updated, error } = await supabaseAdmin
      .from('form_questions')
      .update({
        ...(label_en !== undefined && { label_en }),
        ...(label_km !== undefined && { label_km }),
        ...(field_type !== undefined && { field_type }),
        ...(is_required !== undefined && { is_required }),
        ...(sort_order !== undefined && { sort_order }),
        ...(is_active !== undefined && { is_active }),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error || !updated) {
      return res.status(404).json({ error: 'Question not found.' });
    }

    if (Array.isArray(options)) {
      await supabaseAdmin.from('form_options').delete().eq('question_id', id);
      if (options.length > 0) {
        const optionRows = options.map((opt, idx) => ({
          question_id: id,
          label_en: opt.label_en || opt.value,
          label_km: opt.label_km || '',
          value: opt.value || opt.label_en,
          sort_order: idx + 1,
          is_active: true,
        }));
        await supabaseAdmin.from('form_options').insert(optionRows);
      }
    }

    await logActivity({
      adminId: req.admin.id,
      adminEmail: req.admin.email,
      action: 'FORM_QUESTION_UPDATED',
      targetType: 'form_question',
      targetId: id,
    });

    return res.json({ data: updated });
  } catch (err) {
    console.error('[FormBuilder] updateFormQuestion error:', err);
    return res.status(500).json({ error: 'Failed to update question.' });
  }
}

export async function deleteFormQuestion(req, res) {
  try {
    const { id } = req.params;
    const { data: q } = await supabaseAdmin
      .from('form_questions')
      .select('is_system, label_en')
      .eq('id', id)
      .single();

    if (!q) return res.status(404).json({ error: 'Question not found.' });
    if (q.is_system) {
      return res.status(400).json({
        error: 'Core system questions cannot be deleted (you can hide them instead).',
      });
    }

    const { error } = await supabaseAdmin.from('form_questions').delete().eq('id', id);
    if (error) return res.status(500).json({ error: error.message });

    await logActivity({
      adminId: req.admin.id,
      adminEmail: req.admin.email,
      action: 'FORM_QUESTION_DELETED',
      targetType: 'form_question',
      targetId: id,
      details: { label_en: q.label_en },
    });

    return res.json({ message: 'Question deleted.' });
  } catch (err) {
    console.error('[FormBuilder] deleteFormQuestion error:', err);
    return res.status(500).json({ error: 'Failed to delete question.' });
  }
}
