import React, { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import { apiRequest } from '../services/api';
import { exportApplicationsToExcel, exportApplicationsToPDF } from '../utils/exportUtils';

export default function ReportsPage() {
  const [period, setPeriod] = useState('daily');
  const [report, setReport] = useState({ summary: {}, data: [] });
  const [loading, setLoading] = useState(true);

  const loadReport = async (selectedPeriod) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/reports?period=${selectedPeriod}`);
      setReport(res);
    } catch (err) {
      console.error('Failed to load report:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport(period);
  }, [period]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Reports &amp; Exports</h2>
          <p className="text-sm text-purple-300/70">
            Daily, Weekly, and Monthly application reports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            onClick={() => exportApplicationsToPDF(report.data, `${period.toUpperCase()} Report`)}
            className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Export PDF
          </button>
          <button
            onClick={() => exportApplicationsToExcel(report.data, `emscv_${period}_report.xlsx`)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Excel
          </button>
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl bg-[#261D3A] hover:bg-purple-600 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Print
          </button>
        </div>
      </div>

      {/* Period Tabs */}
      <div className="flex gap-2 no-print">
        {['daily', 'weekly', 'monthly'].map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-4 py-2 rounded-xl text-sm font-medium capitalize cursor-pointer transition ${
              period === p
                ? 'bg-purple-600 text-white'
                : 'bg-[#1C152B] border border-[#2E2346] text-purple-300 hover:text-white'
            }`}
          >
            {p} Report
          </button>
        ))}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total', val: report.summary?.total || 0 },
          { label: 'Pending', val: report.summary?.pending || 0 },
          { label: 'Under Review', val: report.summary?.underReview || 0 },
          { label: 'Approved', val: report.summary?.approved || 0 },
          { label: 'Rejected', val: report.summary?.rejected || 0 },
        ].map((item) => (
          <div key={item.label} className="bg-[#1C152B] border border-[#2E2346] rounded-xl p-4">
            <div className="text-xs text-purple-300/70">{item.label}</div>
            <div className="text-xl font-bold text-white mt-1">{item.val}</div>
          </div>
        ))}
      </div>

      {/* Data Table */}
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
                <th className="px-4 py-3">Date &amp; Time</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2346]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-purple-300/60">
                    Generating report...
                  </td>
                </tr>
              ) : report.data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-purple-300/50">
                    No applications in this period.
                  </td>
                </tr>
              ) : (
                report.data.map((app) => (
                  <tr key={app.id}>
                    <td className="px-4 py-3 font-mono text-xs text-purple-300">
                      {app.application_number}
                    </td>
                    <td className="px-4 py-3 text-white">{app.name}</td>
                    <td className="px-4 py-3 text-purple-200">{app.applicant_id}</td>
                    <td className="px-4 py-3 text-purple-200">{app.gender}</td>
                    <td className="px-4 py-3 text-purple-200">{app.play_time}</td>
                    <td className="px-4 py-3 text-xs text-purple-300/80">
                      {app.registration_date} {app.registration_time}
                    </td>
                    <td className="px-4 py-3 text-xs">{app.status}</td>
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
