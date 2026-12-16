import React, { useEffect, useState } from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown, Eye, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';

export default function FormBuilderPage() {
  const [questions, setQuestions] = useState([]);
  const [newQ, setNewQ] = useState({
    label_en: '',
    label_km: '',
    field_type: 'text',
    is_required: false,
    optionsText: '',
  });

  const loadQuestions = async () => {
    try {
      const res = await apiRequest('/form-questions');
      setQuestions(res.data || []);
    } catch (err) {
      console.error('Failed to load form questions:', err);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    const options = newQ.optionsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((val) => ({ label_en: val, label_km: '', value: val }));

    try {
      await apiRequest('/form-questions', {
        method: 'POST',
        body: JSON.stringify({
          label_en: newQ.label_en,
          label_km: newQ.label_km,
          field_type: newQ.field_type,
          is_required: newQ.is_required,
          sort_order: questions.length + 1,
          options,
        }),
      });
      setNewQ({ label_en: '', label_km: '', field_type: 'text', is_required: false, optionsText: '' });
      loadQuestions();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleToggleRequired = async (q) => {
    await apiRequest(`/form-questions/${q.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_required: !q.is_required }),
    });
    loadQuestions();
  };

  const handleMove = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= questions.length) return;
    const q1 = questions[index];
    const q2 = questions[targetIdx];

    await Promise.all([
      apiRequest(`/form-questions/${q1.id}`, {
        method: 'PUT',
        body: JSON.stringify({ sort_order: q2.sort_order }),
      }),
      apiRequest(`/form-questions/${q2.id}`, {
        method: 'PUT',
        body: JSON.stringify({ sort_order: q1.sort_order }),
      }),
    ]);
    loadQuestions();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this custom question? Historical answers will be preserved.')) return;
    try {
      await apiRequest(`/form-questions/${id}`, { method: 'DELETE' });
      loadQuestions();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Dynamic Form Builder</h2>
          <p className="text-sm text-purple-300/70">
            Configure questions, order, options &amp; required rules
          </p>
        </div>
        <Link
          to="/"
          target="_blank"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium transition"
        >
          <Eye className="w-4 h-4" /> Preview Public Form
        </Link>
      </div>

      {/* Add New Question */}
      <form
        onSubmit={handleAddQuestion}
        className="bg-[#1C152B] border border-[#2E2346] rounded-2xl p-5 space-y-4"
      >
        <h3 className="text-sm font-semibold text-white">Add New Custom Question</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Question (English)"
            value={newQ.label_en}
            onChange={(e) => setNewQ({ ...newQ, label_en: e.target.value })}
            className="px-3 py-2 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white"
          />
          <input
            type="text"
            placeholder="Question (Khmer - Optional)"
            value={newQ.label_km}
            onChange={(e) => setNewQ({ ...newQ, label_km: e.target.value })}
            className="px-3 py-2 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white"
          />
          <select
            value={newQ.field_type}
            onChange={(e) => setNewQ({ ...newQ, field_type: e.target.value })}
            className="px-3 py-2 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white"
          >
            <option value="text">Text Field</option>
            <option value="textarea">Textarea</option>
            <option value="select">Dropdown</option>
            <option value="radio">Radio Buttons</option>
            <option value="checkbox">Checkbox</option>
            <option value="date">Date</option>
            <option value="time">Time</option>
          </select>
          <label className="flex items-center gap-2 text-sm text-purple-200 px-2">
            <input
              type="checkbox"
              checked={newQ.is_required}
              onChange={(e) => setNewQ({ ...newQ, is_required: e.target.checked })}
            />
            Required Field
          </label>
        </div>

        {['select', 'radio', 'checkbox'].includes(newQ.field_type) && (
          <input
            type="text"
            placeholder="Options (comma-separated, e.g. Option A, Option B, Option C)"
            value={newQ.optionsText}
            onChange={(e) => setNewQ({ ...newQ, optionsText: e.target.value })}
            className="w-full px-3 py-2 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white"
          />
        )}

        <button
          type="submit"
          className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Question
        </button>
      </form>

      {/* Existing Questions */}
      <div className="space-y-3">
        {questions.map((q, idx) => (
          <div
            key={q.id}
            className="bg-[#1C152B] border border-[#2E2346] rounded-xl p-4 flex items-center justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-purple-400">#{idx + 1}</span>
                <span className="font-medium text-white">
                  {q.label_en} {q.label_km ? `/ ${q.label_km}` : ''}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#261D3A] text-xs text-purple-300">
                  {q.field_type}
                </span>
                {q.is_system && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 text-xs">
                    <Lock className="w-3 h-3" /> Core
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleToggleRequired(q)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                  q.is_required
                    ? 'bg-red-500/20 text-red-300'
                    : 'bg-[#261D3A] text-purple-300'
                }`}
              >
                {q.is_required ? 'Required' : 'Optional'}
              </button>
              <button
                onClick={() => handleMove(idx, -1)}
                disabled={idx === 0}
                className="p-1.5 rounded-lg bg-[#261D3A] disabled:opacity-40 cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleMove(idx, 1)}
                disabled={idx === questions.length - 1}
                className="p-1.5 rounded-lg bg-[#261D3A] disabled:opacity-40 cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              {!q.is_system && (
                <button
                  onClick={() => handleDelete(q.id)}
                  className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-600 text-red-300 hover:text-white cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
