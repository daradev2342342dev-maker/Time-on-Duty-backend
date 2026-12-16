import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Search,
  Eye,
  Edit3,
  Trash2,
  Check,
  X,
  Printer,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { exportSingleApplicationPDF } from '../utils/exportUtils';

export default function ApplicationsPage() {
  const { refreshTick } = useOutletContext() || { refreshTick: 0 };
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    gender: '',
    play_time: '',
    status: '',
    date: '',
    sort: 'newest',
    page: 1,
  });

  const [selectedApp, setSelectedApp] = useState(null);
  const [editingApp, setEditingApp] = useState(null);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params.set(k, String(v));
      });
      const res = await apiRequest(`/applications?${params.toString()}`);
      setApplications(res.data || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      console.error('Failed to fetch applications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [filters, refreshTick]);

  const handleStatusChange = async (id, status) => {
    try {
      await apiRequest(`/applications/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      fetchApplications();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (id, appNumber) => {
    if (!window.confirm(`Delete application ${appNumber}? This cannot be undone.`)) return;
    try {
      await apiRequest(`/applications/${id}`, { method: 'DELETE' });
      fetchApplications();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/applications/${editingApp.id}`, {
        method: 'PUT',
        body: JSON.stringify(editingApp),
      });
      setEditingApp(null);
      fetchApplications();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Applications</h2>
          <p className="text-sm text-purple-300/70">
            Total {pagination.total} applications in database
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-[#1C152B] border border-[#2E2346] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-purple-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search Name, Applicant ID, App ID..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
            className="w-full pl-9 pr-3 py-2 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white placeholder-purple-300/40 focus:outline-none focus:border-purple-500"
          />
        </div>

        <select
          value={filters.gender}
          onChange={(e) => setFilters({ ...filters, gender: e.target.value, page: 1 })}
          className="px-3 py-2 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white"
        >
          <option value="">All Genders</option>
          <option value="Male">Male</option>
          <option value="Female">Female</option>
          <option value="Other">Other</option>
        </select>

        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
          className="px-3 py-2 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white"
        >
          <option value="">All Statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="UNDER REVIEW">UNDER REVIEW</option>
          <option value="APPROVED">APPROVED</option>
          <option value="REJECTED">REJECTED</option>
        </select>

        <select
          value={filters.play_time}
          onChange={(e) => setFilters({ ...filters, play_time: e.target.value, page: 1 })}
          className="px-3 py-2 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white"
        >
          <option value="">All Play Times</option>
          {[
            '1–2h', '2–3h', '3–4h', '4–5h', '5–6h',
            '6–7h', '7–8h', '8–9h', '9–10h', '10–11h', '11–12h',
          ].map((pt) => (
            <option key={pt} value={pt}>{pt}</option>
          ))}
        </select>

        <select
          value={filters.sort}
          onChange={(e) => setFilters({ ...filters, sort: e.target.value, page: 1 })}
          className="px-3 py-2 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-[#1C152B] border border-[#2E2346] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#161024] text-purple-300/70 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Application ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Applicant ID</th>
                <th className="px-4 py-3">Gender</th>
                <th className="px-4 py-3">Play Time</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2346]">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-purple-300/60">
                    Loading applications...
                  </td>
                </tr>
              ) : applications.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-purple-300/50">
                    No matching applications found.
                  </td>
                </tr>
              ) : (
                applications.map((app) => (
                  <tr key={app.id} className="hover:bg-[#231B36] transition">
                    <td className="px-4 py-3 font-mono text-xs text-purple-300">
                      {app.application_number}
                    </td>
                    <td className="px-4 py-3 font-medium text-white">{app.name}</td>
                    <td className="px-4 py-3 text-purple-200">{app.applicant_id}</td>
                    <td className="px-4 py-3 text-purple-200">{app.gender}</td>
                    <td className="px-4 py-3 text-purple-200">{app.play_time}</td>
                    <td className="px-4 py-3 text-xs text-purple-300/80">
                      {app.registration_date}
                    </td>
                    <td className="px-4 py-3 text-xs text-purple-300/80">
                      {app.registration_time}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        className="px-2 py-1 rounded-lg text-xs font-medium bg-[#120D1D] border border-[#2E2346] text-white"
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="UNDER REVIEW">UNDER REVIEW</option>
                        <option value="APPROVED">APPROVED</option>
                        <option value="REJECTED">REJECTED</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setSelectedApp(app)}
                          title="View"
                          className="p-1.5 rounded-lg bg-[#261D3A] hover:bg-purple-600 text-purple-200 hover:text-white transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setEditingApp({ ...app })}
                          title="Edit"
                          className="p-1.5 rounded-lg bg-[#261D3A] hover:bg-blue-600 text-purple-200 hover:text-white transition cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleStatusChange(app.id, 'APPROVED')}
                          title="Approve"
                          className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-600 text-emerald-300 hover:text-white transition cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleStatusChange(app.id, 'REJECTED')}
                          title="Reject"
                          className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-600 text-red-300 hover:text-white transition cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => exportSingleApplicationPDF(app)}
                          title="Print / Download PDF"
                          className="p-1.5 rounded-lg bg-[#261D3A] hover:bg-purple-600 text-purple-200 hover:text-white transition cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(app.id, app.application_number)}
                          title="Delete"
                          className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-600 text-red-300 hover:text-white transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-[#2E2346] flex items-center justify-between text-xs text-purple-300">
          <span>
            Page {pagination.page} of {Math.max(1, pagination.totalPages)}
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={pagination.page <= 1}
              onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
              className="p-1.5 rounded-lg bg-[#261D3A] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
              className="p-1.5 rounded-lg bg-[#261D3A] disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* View Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#1C152B] border border-[#2E2346] rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">{selectedApp.application_number}</h3>
              <button onClick={() => setSelectedApp(null)} className="text-purple-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-purple-300/60 block text-xs">Name</span>{selectedApp.name}</div>
              <div><span className="text-purple-300/60 block text-xs">Applicant ID</span>{selectedApp.applicant_id}</div>
              <div><span className="text-purple-300/60 block text-xs">Gender</span>{selectedApp.gender}</div>
              <div><span className="text-purple-300/60 block text-xs">Play Time</span>{selectedApp.play_time}</div>
              <div><span className="text-purple-300/60 block text-xs">Phone</span>{selectedApp.phone || '—'}</div>
              <div><span className="text-purple-300/60 block text-xs">Email</span>{selectedApp.email || '—'}</div>
              <div><span className="text-purple-300/60 block text-xs">Registered</span>{selectedApp.registration_date} {selectedApp.registration_time}</div>
              <div><span className="text-purple-300/60 block text-xs">Status</span>{selectedApp.status}</div>
            </div>
            <div className="text-sm">
              <span className="text-purple-300/60 block text-xs mb-1">Additional Info</span>
              <p className="p-3 rounded-lg bg-[#120D1D] text-purple-100">{selectedApp.additional_info || '—'}</p>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingApp && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-[#1C152B] border border-[#2E2346] rounded-2xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Edit {editingApp.application_number}</h3>
              <button type="button" onClick={() => setEditingApp(null)} className="text-purple-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-purple-300/70">Name</label>
                <input
                  type="text"
                  required
                  value={editingApp.name}
                  onChange={(e) => setEditingApp({ ...editingApp, name: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-purple-300/70">Applicant ID</label>
                <input
                  type="text"
                  required
                  value={editingApp.applicant_id}
                  onChange={(e) => setEditingApp({ ...editingApp, applicant_id: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-purple-300/70">Phone</label>
                <input
                  type="text"
                  value={editingApp.phone || ''}
                  onChange={(e) => setEditingApp({ ...editingApp, phone: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white"
                />
              </div>
              <div>
                <label className="text-xs text-purple-300/70">Email</label>
                <input
                  type="email"
                  value={editingApp.email || ''}
                  onChange={(e) => setEditingApp({ ...editingApp, email: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-[#120D1D] border border-[#2E2346] rounded-lg text-sm text-white"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                className="px-4 py-2 rounded-lg bg-[#261D3A] text-sm text-purple-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-sm text-white font-medium cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
