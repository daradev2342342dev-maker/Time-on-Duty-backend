import React, { useEffect, useState } from 'react';
import { LogIn, LogOut, Play, Square } from 'lucide-react';
import { apiRequest } from '../services/api';
import { formatPhnomPenhDateTime } from '../utils/dateTime';

export default function AttendancePage() {
  const [records, setRecords] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [attRes, appRes] = await Promise.all([
        apiRequest('/attendance'),
        apiRequest('/applications?limit=100'),
      ]);
      setRecords(attRes.data || []);
      setApplications(appRes.data || []);
    } catch (err) {
      console.error('Failed to load attendance:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCheckIn = async (e) => {
    e.preventDefault();
    setError('');
    if (!selectedAppId) return;
    try {
      await apiRequest('/attendance/check-in', {
        method: 'POST',
        body: JSON.stringify({ application_id: selectedAppId, notes }),
      });
      setNotes('');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCheckOut = async (attendanceId) => {
    setError('');
    try {
      await apiRequest('/attendance/check-out', {
        method: 'POST',
        body: JSON.stringify({ attendance_id: attendanceId }),
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleInterview = async (attendanceId, action) => {
    try {
      await apiRequest(`/attendance/${attendanceId}/interview`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Attendance Management</h2>
        <p className="text-sm text-purple-300/70">
          Track Check-In, Check-Out, Interview Start/End &amp; Duration
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Check-In Form */}
      <form
        onSubmit={handleCheckIn}
        className="bg-[#1C152B] border border-[#2E2346] rounded-2xl p-5 flex flex-col sm:flex-row gap-3 items-end"
      >
        <div className="flex-1 w-full">
          <label className="block text-xs text-purple-300/70 mb-1">Select Applicant</label>
          <select
            required
            value={selectedAppId}
            onChange={(e) => setSelectedAppId(e.target.value)}
            className="w-full px-3 py-2.5 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white"
          >
            <option value="">-- Choose Applicant --</option>
            {applications.map((app) => (
              <option key={app.id} value={app.id}>
                {app.application_number} — {app.name} ({app.applicant_id})
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1 w-full">
          <label className="block text-xs text-purple-300/70 mb-1">Notes (Optional)</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Arrived for interview"
            className="w-full px-3 py-2.5 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white"
          />
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition cursor-pointer shrink-0"
        >
          <LogIn className="w-4 h-4" />
          Check In
        </button>
      </form>

      {/* Attendance History Table */}
      <div className="bg-[#1C152B] border border-[#2E2346] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#161024] text-purple-300/70 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Check-In</th>
                <th className="px-4 py-3">Check-Out</th>
                <th className="px-4 py-3">Interview</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2346]">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-purple-300/50">
                    No attendance records yet.
                  </td>
                </tr>
              ) : (
                records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#231B36]">
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">
                        {rec.applications?.name || 'Unknown'}
                      </div>
                      <div className="text-xs text-purple-300/70">
                        {rec.applications?.application_number}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-purple-200">
                      {formatPhnomPenhDateTime(rec.check_in_time)}
                    </td>
                    <td className="px-4 py-3 text-xs text-purple-200">
                      {formatPhnomPenhDateTime(rec.check_out_time)}
                    </td>
                    <td className="px-4 py-3 text-xs text-purple-200">
                      <div>Start: {formatPhnomPenhDateTime(rec.interview_start_time)}</div>
                      <div>End: {formatPhnomPenhDateTime(rec.interview_end_time)}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-cyan-300">
                      {rec.duration_minutes ? `${rec.duration_minutes} min` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {!rec.interview_start_time && (
                          <button
                            onClick={() => handleInterview(rec.id, 'start')}
                            className="px-2.5 py-1 rounded-lg bg-blue-600/20 text-blue-300 hover:bg-blue-600 hover:text-white text-xs inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3 h-3" /> Start
                          </button>
                        )}
                        {rec.interview_start_time && !rec.interview_end_time && (
                          <button
                            onClick={() => handleInterview(rec.id, 'end')}
                            className="px-2.5 py-1 rounded-lg bg-amber-600/20 text-amber-300 hover:bg-amber-600 hover:text-white text-xs inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Square className="w-3 h-3" /> End
                          </button>
                        )}
                        {!rec.check_out_time && (
                          <button
                            onClick={() => handleCheckOut(rec.id)}
                            className="px-2.5 py-1 rounded-lg bg-red-600/20 text-red-300 hover:bg-red-600 hover:text-white text-xs inline-flex items-center gap-1 cursor-pointer"
                          >
                            <LogOut className="w-3 h-3" /> Check Out
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
