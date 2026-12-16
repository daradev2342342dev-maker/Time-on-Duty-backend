import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Clock,
  Wrench,
  BarChart3,
  History,
  Settings,
  LogOut,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Bell,
  X,
  Menu,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useRealtimeApplications } from '../hooks/useRealtimeApplications';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/applications', label: 'Applications', icon: FileText },
  { to: '/admin/attendance', label: 'Attendance', icon: Clock },
  { to: '/admin/form-builder', label: 'Form Builder', icon: Wrench },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/logs', label: 'Activity Logs', icon: History },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const { connectionStatus, latestNotification, dismissNotification } =
    useRealtimeApplications({
      soundEnabled,
      onAnyChange: () => setRefreshTick((t) => t + 1),
    });

  const handleLogout = async () => {
    await signOut();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen bg-[#120D1D] text-purple-50 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#1C152B] border-r border-[#2E2346] flex flex-col transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-[#2E2346] flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight">EMSCV Admin</h1>
            <p className="text-[11px] text-purple-300/60">CV Management System</p>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-purple-300 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    isActive
                      ? 'bg-purple-600 text-white shadow-lg shadow-purple-900/40'
                      : 'text-purple-200/75 hover:bg-[#261D3A] hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#2E2346]">
          <div className="px-3 py-2 mb-2 text-xs text-purple-300/70 truncate">
            {user?.email || 'Admin'}
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-300 hover:bg-red-500/10 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="h-16 bg-[#1C152B]/80 backdrop-blur border-b border-[#2E2346] px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-[#261D3A] text-purple-200"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Live Connection Status */}
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${
                connectionStatus === 'CONNECTED'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : connectionStatus === 'CONNECTING'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                  : 'bg-red-500/10 border-red-500/30 text-red-300'
              }`}
            >
              {connectionStatus === 'CONNECTED' ? (
                <Wifi className="w-3.5 h-3.5" />
              ) : (
                <WifiOff className="w-3.5 h-3.5" />
              )}
              <span>
                {connectionStatus === 'CONNECTED'
                  ? 'Realtime Live'
                  : connectionStatus === 'CONNECTING'
                  ? 'Connecting...'
                  : 'Disconnected'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setSoundEnabled((s) => !s)}
              title={soundEnabled ? 'Mute notifications' : 'Enable notification sound'}
              className="p-2 rounded-lg bg-[#261D3A] hover:bg-[#32264D] text-purple-200 transition cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Realtime New Application Toast */}
        {latestNotification && (
          <div className="mx-4 sm:mx-6 mt-4 bg-purple-600/20 border border-purple-500/50 rounded-xl p-4 flex items-start justify-between gap-4 shadow-lg animate-pulse">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-purple-500 text-white">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  New Application Received! ({latestNotification.application_number})
                </p>
                <p className="text-xs text-purple-200 mt-0.5">
                  {latestNotification.name} (ID: {latestNotification.applicant_id}) •{' '}
                  {latestNotification.gender} • Play Time: {latestNotification.play_time} •{' '}
                  {latestNotification.registration_date} {latestNotification.registration_time}
                </p>
              </div>
            </div>
            <button
              onClick={dismissNotification}
              className="text-purple-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
          <Outlet context={{ refreshTick }} />
        </main>
      </div>
    </div>
  );
}
