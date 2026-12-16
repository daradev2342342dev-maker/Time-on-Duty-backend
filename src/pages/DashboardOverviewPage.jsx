import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Users,
  CalendarCheck,
  Clock,
  CheckCircle2,
  XCircle,
  UserCheck,
  RefreshCw,
} from 'lucide-react';
import { apiRequest } from '../services/api';

const STAT_CARDS = [
  { key: 'totalApplications', label: 'Total Applications', icon: Users, color: 'text-purple-400' },
  { key: 'todaysApplications', label: "Today's Applications", icon: CalendarCheck, color: 'text-blue-400' },
  { key: 'pending', label: 'Pending', icon: Clock, color: 'text-amber-400' },
  { key: 'approved', label: 'Approved', icon: CheckCircle2, color: 'text-emerald-400' },
  { key: 'rejected', label: 'Rejected', icon: XCircle, color: 'text-red-400' },
  { key: 'checkedIn', label: 'Checked In', icon: UserCheck, color: 'text-cyan-400' },
];

export default function DashboardOverviewPage() {
  const { refreshTick } = useOutletContext() || { refreshTick: 0 };
  const [stats, setStats] = useState({
    totalApplications: 0,
    todaysApplications: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    checkedIn: 0,
  });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadStats = async () => {
    try {
      const res = await apiRequest('/dashboard/stats');
      setStats(res.stats);
      setRecent(res.recentApplications || []);
    } catch (err) {
      console.error('Failed to load dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, [refreshTick]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Dashboard Overview</h2>
          <p className="text-sm text-purple-300/70">
            Live statistics &amp; realtime incoming applications
          </p>
        </div>
        <button
          onClick={loadStats}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C152B] border border-[#2E2346] hover:border-purple-500 text-xs font-medium text-purple-200 transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* 6 Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {STAT_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.key}
              className="bg-[#1C152B] border border-[#2E2346] rounded-2xl p-4 shadow-sm"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-purple-300/70">{card.label}</span>
                <Icon className={`w-4 h-4 ${card.color}`} />
              </div>
              <p className="text-2xl font-bold text-white">{stats[card.key] ?? 0}</p>
            </div>
          );
        })}
      </div>

      {/* Recent Applications */}
      <div className="bg-[#1C152B] border border-[#2E2346] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#2E2346] flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">Recent Applications</h3>
          <span className="text-xs text-purple-300/70">Auto-updates in realtime</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#161024] text-purple-300/70 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Application ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Applicant ID</th>
                <th className="px-4 py-3">Gender</th>
                <th className="px-4 py-3">Play Time</th>
                <th className="px-4 py-3">Date &amp; Time</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2346]">
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-purple-300/50">
                    No applications yet.
                  </td>
                </tr>
              ) : (
                recent.map((app) => (
                  <tr key={app.id} className="hover:bg-[#231B36] transition">
                    <td className="px-4 py-3 font-mono text-xs text-purple-300">
                      {app.application_number}
                    </td>
                    <td className="px-4 py-3 font-medium text-white">{app.name}</td>
                    <td className="px-4 py-3 text-purple-200">{app.applicant_id}</td>
                    <td className="px-4 py-3 text-purple-200">{app.gender}</td>
                    <td className="px-4 py-3 text-purple-200">{app.play_time}</td>
                    <td className="px-4 py-3 text-xs text-purple-300/80">
                      {app.registration_date} {app.registration_time}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          app.status === 'APPROVED'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : app.status === 'REJECTED'
                            ? 'bg-red-500/15 text-red-300'
                            : app.status === 'UNDER REVIEW'
                            ? 'bg-blue-500/15 text-blue-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {app.status}
                      </span>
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
