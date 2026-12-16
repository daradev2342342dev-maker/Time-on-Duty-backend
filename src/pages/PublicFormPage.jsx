import React, { useEffect, useState } from 'react';
import { Send, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../services/api';

const PLAY_TIME_OPTIONS = [
  '1–2h',
  '2–3h',
  '3–4h',
  '4–5h',
  '5–6h',
  '6–7h',
  '7–8h',
  '8–9h',
  '9–10h',
  '10–11h',
  '11–12h',
];

const WORK_SHIFT_OPTIONS = [
  { value: 'Morning', label: 'Morning / វេនព្រឹក' },
  { value: 'Afternoon', label: 'Afternoon / វេនរសៀល' },
  { value: 'Evening', label: 'Evening / វេនល្ងាច' },
  { value: 'Morning + Afternoon', label: 'Morning + Afternoon / ព្រឹក + រសៀល' },
  { value: 'Afternoon + Evening', label: 'Afternoon + Evening / រសៀល + ល្ងាច' },
  { value: 'At Night', label: 'At Night / ពេលយប់' },
  { value: 'Other', label: 'Other / ផ្សេងៗ' },
];

export default function PublicFormPage() {
  const [formData, setFormData] = useState({
    name: '',
    applicant_id: '',
    gender: '',
    additional_info: '',
    phone: '',
    email: '',
    play_time: '',
    work_shift: '',
  });
  const [customQuestions, setCustomQuestions] = useState([]);
  const [customAnswers, setCustomAnswers] = useState({});
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState(null);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    apiRequest('/form-questions/public')
      .then((res) => {
        const extras = (res.data || []).filter((q) => !q.is_system);
        setCustomQuestions(extras);
      })
      .catch(() => {
        // Fallback silently if backend is not yet reachable
      });
  }, []);

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      newErrors.name = 'សូមបញ្ចូលឈ្មោះ / Please enter your full name.';
    }
    if (!formData.applicant_id.trim() || !/^[A-Za-z0-9_-]{2,40}$/.test(formData.applicant_id.trim())) {
      newErrors.applicant_id =
        'សូមបញ្ចូលអត្តលេខត្រឹមត្រូវ (2–40 តួអក្សរ) / Please enter a valid Applicant ID.';
    }
    if (!formData.gender) {
      newErrors.gender = 'សូមជ្រើសរើសភេទ / Please select your gender.';
    }
    if (!formData.play_time) {
      newErrors.play_time = 'សូមជ្រើសរើសរយៈពេលលេង / Please choose your daily play time.';
    }
    if (!formData.work_shift) {
      newErrors.work_shift = 'សូមជ្រើសរើសវេនធ្វើការ / Please choose your work shift.';
    }

    customQuestions.forEach((q) => {
      if (q.is_required) {
        const val = customAnswers[q.id];
        if (!val || (Array.isArray(val) && val.length === 0) || !String(val).trim()) {
          newErrors[`custom_${q.id}`] = 'This field is required / ទាមទារការបំពេញ។';
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitResult(null);

    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        custom_answers: [
          {
            question_id: null,
            question_label: 'Work Shift',
            value: formData.work_shift,
          },
          ...customQuestions.map((q) => ({
            question_id: q.id,
            question_label: q.label_en,
            value: Array.isArray(customAnswers[q.id])
              ? customAnswers[q.id].join(', ')
              : customAnswers[q.id] || '',
          })),
        ],
      };

      const res = await apiRequest('/applications', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      setSubmitResult(res.data);
      setFormData({
        name: '',
        applicant_id: '',
        gender: '',
        additional_info: '',
        phone: '',
        email: '',
        play_time: '',
        work_shift: '',
      });
      setCustomAnswers({});
      setErrors({});
    } catch (err) {
      setSubmitError(err.message || 'Submission failed. Please try again.');
      if (err.details) {
        setErrors((prev) => ({ ...prev, ...err.details }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FCE7E7] py-6 px-4 sm:py-10">
      <div className="max-w-2xl mx-auto space-y-4">
        {/* Google Forms-style Header Card */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="h-2.5 bg-[#FF0000]" />
          <div className="p-6 sm:p-7">
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              INTERVIEW TIME EMS Time on Duty | ពេលសម្ភាសន៍ ពេលធ្វើការរបស់ EMS
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              Please fill out all required fields below. / សូមបំពេញព័ត៌មានដែលទាមទារខាងក្រោម។
            </p>
            <p className="mt-3 text-xs text-red-600 font-medium">* Indicates required question</p>
          </div>
        </div>

        {/* Success Banner */}
        {submitResult && (
          <div className="bg-white rounded-xl border-l-4 border-l-green-600 border border-gray-200 shadow-sm p-6">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-green-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-gray-900">
                  Application Submitted Successfully! / បានបញ្ជូនពាក្យសុំដោយជោគជ័យ!
                </h2>
                <p className="text-sm text-gray-700">
                  Application ID:{' '}
                  <span className="font-bold text-purple-700">
                    {submitResult.application_number}
                  </span>
                </p>
                <p className="text-sm text-gray-600">
                  Name: <span className="font-medium">{submitResult.name}</span> (ID:{' '}
                  {submitResult.applicant_id})
                </p>
                <p className="text-xs text-gray-500">
                  Recorded on {submitResult.registration_date} at {submitResult.registration_time}{' '}
                  (Asia/Phnom_Penh)
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error Banner */}
        {submitError && (
          <div className="bg-white rounded-xl border-l-4 border-l-red-600 border border-gray-200 shadow-sm p-4 flex items-center gap-3 text-red-700">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm font-medium">{submitError}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Question 1: Name & ID */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <label className="block text-base font-medium text-gray-900 mb-4">
              1. Name &amp; ID / ឈ្មោះ និង អត្តលេខ <span className="text-red-600">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Full Name / ឈ្មោះពេញ <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter your name"
                  className={`w-full px-3 py-2.5 text-sm border-b-2 bg-gray-50 rounded-t-md focus:outline-none focus:border-red-600 transition ${
                    errors.name ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Applicant ID / អត្តលេខ <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={formData.applicant_id}
                  onChange={(e) => setFormData({ ...formData, applicant_id: e.target.value })}
                  placeholder="e.g. ID-1024"
                  className={`w-full px-3 py-2.5 text-sm border-b-2 bg-gray-50 rounded-t-md focus:outline-none focus:border-red-600 transition ${
                    errors.applicant_id ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.applicant_id && (
                  <p className="mt-1 text-xs text-red-600">{errors.applicant_id}</p>
                )}
              </div>
            </div>
          </div>

          {/* Question 2: Gender */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <label className="block text-base font-medium text-gray-900 mb-3">
              2. Gender / ភេទ <span className="text-red-600">*</span>
            </label>
            <div className="space-y-2.5">
              {[
                { value: 'Male', label: 'Male / ប្រុស' },
                { value: 'Female', label: 'Female / ស្រី' },
                { value: 'Other', label: 'Other / ផ្សេងៗ' },
              ].map((opt) => (
                <label
                  key={opt.value}
                  className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-gray-50 cursor-pointer transition"
                >
                  <input
                    type="radio"
                    name="gender"
                    value={opt.value}
                    checked={formData.gender === opt.value}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-4 h-4 text-red-600 focus:ring-red-500 border-gray-300"
                  />
                  <span className="text-sm text-gray-800">{opt.label}</span>
                </label>
              ))}
            </div>
            {errors.gender && <p className="mt-2 text-xs text-red-600">{errors.gender}</p>}
          </div>

          {/* Question 3: Play Time */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <label className="block text-base font-medium text-gray-900 mb-3">
              3. Play Time / រយៈពេលលេងក្នុងមួយថ្ងៃ <span className="text-red-600">*</span>
            </label>
            <select
              value={formData.play_time}
              onChange={(e) => setFormData({ ...formData, play_time: e.target.value })}
              className={`w-full sm:w-64 px-3 py-2.5 text-sm border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-600 transition ${
                errors.play_time ? 'border-red-500' : 'border-gray-300'
              }`}
            >
              <option value="">Choose / ជ្រើសរើស</option>
              {PLAY_TIME_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            {errors.play_time && <p className="mt-2 text-xs text-red-600">{errors.play_time}</p>}
          </div>

          {/* 4. Work Shift */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
            <label className="block text-base font-medium text-gray-900 mb-3">
              4. Work Shift / វេនធ្វើការ <span className="text-red-600">*</span>
            </label>
            <div className="space-y-2.5">
              {WORK_SHIFT_OPTIONS.map((option) => (
                <label key={option.value} className="flex items-center gap-3 cursor-pointer group">
                  <input
                    type="radio"
                    name="work_shift"
                    value={option.value}
                    checked={formData.work_shift === option.value}
                    onChange={(e) => setFormData({ ...formData, work_shift: e.target.value })}
                    className="w-4 h-4 text-red-600 border-gray-300 focus:ring-red-500 cursor-pointer"
                  />
                  <span className="text-sm text-gray-700 group-hover:text-gray-900">
                    {option.label}
                  </span>
                </label>
              ))}
            </div>
            {errors.work_shift && <p className="mt-2 text-xs text-red-600">{errors.work_shift}</p>}
          </div>

          {/* Dynamic Custom Questions from Form Builder */}
          {customQuestions.map((q, index) => (
            <div key={q.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
              <label className="block text-base font-medium text-gray-900 mb-3">
                {5 + index}. {q.label_en} {q.label_km ? `/ ${q.label_km}` : ''}{' '}
                {q.is_required && <span className="text-red-600">*</span>}
              </label>

              {q.field_type === 'textarea' ? (
                <textarea
                  rows={3}
                  value={customAnswers[q.id] || ''}
                  onChange={(e) => setCustomAnswers({ ...customAnswers, [q.id]: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-gray-50"
                />
              ) : q.field_type === 'select' ? (
                <select
                  value={customAnswers[q.id] || ''}
                  onChange={(e) => setCustomAnswers({ ...customAnswers, [q.id]: e.target.value })}
                  className="w-full sm:w-64 px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                >
                  <option value="">Choose / ជ្រើសរើស</option>
                  {(q.form_options || []).map((opt) => (
                    <option key={opt.id} value={opt.value}>
                      {opt.label_en} {opt.label_km ? `/ ${opt.label_km}` : ''}
                    </option>
                  ))}
                </select>
              ) : q.field_type === 'radio' ? (
                <div className="space-y-2">
                  {(q.form_options || []).map((opt) => (
                    <label key={opt.id} className="flex items-center gap-2.5 text-sm">
                      <input
                        type="radio"
                        name={`custom_${q.id}`}
                        value={opt.value}
                        checked={customAnswers[q.id] === opt.value}
                        onChange={(e) =>
                          setCustomAnswers({ ...customAnswers, [q.id]: e.target.value })
                        }
                      />
                      <span>
                        {opt.label_en} {opt.label_km ? `/ ${opt.label_km}` : ''}
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <input
                  type={
                    q.field_type === 'date'
                      ? 'date'
                      : q.field_type === 'time'
                      ? 'time'
                      : 'text'
                  }
                  value={customAnswers[q.id] || ''}
                  onChange={(e) => setCustomAnswers({ ...customAnswers, [q.id]: e.target.value })}
                  className="w-full px-3 py-2 text-sm border-b-2 border-gray-300 bg-gray-50 rounded-t-md focus:outline-none focus:border-red-600"
                />
              )}
              {errors[`custom_${q.id}`] && (
                <p className="mt-2 text-xs text-red-600">{errors[`custom_${q.id}`]}</p>
              )}
            </div>
          ))}

          {/* Red Submit Button */}
          <div className="pt-2 flex items-center justify-between">
            <button
              type="submit"
              disabled={submitting}
              className="w-[177px] h-[42px] bg-[#FF0000] hover:bg-red-700 active:scale-[0.99] disabled:opacity-70 text-white font-medium text-sm rounded-lg shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 text-white" />
                  <span>Submit / បញ្ជូន</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
