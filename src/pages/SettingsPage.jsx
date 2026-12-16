import React from 'react';
import { ShieldCheck, Globe, Clock } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export default function SettingsPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-2xl font-bold text-white">Settings</h2>
        <p className="text-sm text-purple-300/70">System configuration &amp; admin account</p>
      </div>

      <div className="bg-[#1C152B] border border-[#2E2346] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-purple-400" />
          <div>
            <div className="text-sm font-medium text-white">Authenticated Admin</div>
            <div className="text-xs text-purple-300/70">{user?.email}</div>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-3 border-t border-[#2E2346]">
          <Clock className="w-5 h-5 text-cyan-400" />
          <div>
            <div className="text-sm font-medium text-white">System Timezone</div>
            <div className="text-xs text-purple-300/70">
              Asia/Phnom_Penh (DD/MM/YYYY HH:mm:ss) — enforced on database &amp; server
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 pt-3 border-t border-[#2E2346]">
          <Globe className="w-5 h-5 text-emerald-400" />
          <div>
            <div className="text-sm font-medium text-white">Duplicate Applicant ID Policy</div>
            <div className="text-xs text-purple-300/70">
              Controlled via backend environment variable <code>ALLOW_DUPLICATE_APPLICANT_ID</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
