import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  Users,
  Grid3X3,
  ShieldAlert,
  GitCompare,
  RotateCcw,
  Terminal,
  Settings,
  Flame
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: Activity },
  { to: '/personas', label: 'Persona Studio', icon: Users },
  { to: '/matrix', label: 'Flag Matrix', icon: Grid3X3 },
  { to: '/policies', label: 'Policies', icon: ShieldAlert },
  { to: '/regression', label: 'Regression Watch', icon: GitCompare },
  { to: '/replay', label: 'Replay Lab', icon: RotateCcw },
  { to: '/ci', label: 'CI Integration', icon: Terminal },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC = () => {
  return (
    <aside className="w-64 border-r border-[#1f1f2e] bg-[#0c0c14] flex flex-col h-screen fixed left-0 top-0 select-none z-20">
      {/* Brand Header */}
      <div className="h-16 px-6 border-b border-[#1f1f2e] flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-violet-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-violet-900/30">
            <Flame className="h-5 w-5 fill-white/20" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-tight text-white flex items-center">
              FLAG<span className="text-violet-400">TRIPWIRE</span>
            </h1>
            <p className="text-[10px] text-slate-500 font-mono tracking-wider">TEST · DETECT · REPLAY</p>
          </div>
        </div>
      </div>

      {/* Nav List */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
          Modules
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center px-3 py-2 text-xs font-medium rounded-md transition-colors ${
                  isActive
                    ? 'bg-violet-600/15 text-violet-300 border border-violet-500/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#161622]'
                }`
              }
            >
              <Icon className="h-4 w-4 mr-3 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-[#1f1f2e] bg-[#0a0a10]">
        <div className="text-[11px] text-slate-400 flex items-center justify-between">
          <span>Toggle Wars 2026</span>
          <span className="text-violet-400 font-mono font-semibold">Track 03</span>
        </div>
        <p className="text-[10px] text-slate-500 mt-0.5">Self-Hosted Flagsmith</p>
      </div>
    </aside>
  );
};
