import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/api';
import { formatPhnomPenhDateTime } from '../utils/dateTime';

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState([]);

  useEffect(() => {
    apiRequest('/dashboard/logs?limit=50')
      .then((res) => setLogs(res.data || []))
      .catch((err) => console.error('Failed to load logs:', err));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Activity Logs</h2>
        <p className="text-sm text-purple-300/70">Audit trail of all system &amp; admin actions</p>
      </div>

      <div className="bg-[#1C152B] border border-[#2E2346] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#161024] text-purple-300/70 text-xs uppercase">
              <tr>
                <th className="px-4 py-3">Timestamp (Phnom Penh)</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E2346]">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-purple-300/50">
                    No activity logs recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#231B36]">
                    <td className="px-4 py-3 text-xs text-purple-300">
                      {formatPhnomPenhDateTime(log.created_at)}
                    </td>
                    <td className="px-4 py-3 text-xs text-white">{log.admin_email}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-purple-600/20 text-purple-300 text-xs font-mono">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-purple-200">{log.target_type}</td>
                    <td className="px-4 py-3 text-xs text-purple-300/70 font-mono">
                      {JSON.stringify(log.details)}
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
