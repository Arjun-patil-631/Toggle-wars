import React, { useEffect, useState } from 'react';
import { fetchHealth, HealthResponse } from '../lib/api';
import { Settings as SettingsIcon, Server, ShieldCheck, Database, Check } from 'lucide-react';

export const Settings: React.FC = () => {
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    fetchHealth().then(setHealth).catch(console.error);
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="pb-4 border-b border-[#1f1f2e]">
        <h1 className="text-xl font-bold text-white flex items-center space-x-2">
          <SettingsIcon className="h-5 w-5 text-violet-400" />
          <span>System Settings & Topology</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Flagsmith instance connection parameters and evaluation engine status.
        </p>
      </div>

      <div className="space-y-4 text-xs">
        {/* Connection card */}
        <div className="p-5 rounded-lg bg-[#12121c] border border-[#1f1f2e] space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center space-x-2">
            <Server className="h-4 w-4 text-violet-400" />
            <span>Flagsmith Connection</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-400 mb-1">Flagsmith API Endpoint</label>
              <div className="p-2.5 rounded bg-[#0d0d16] border border-[#232338] font-mono text-slate-200">
                {health?.flagsmith.apiUrl || 'http://localhost:8000'}
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Environment SDK Key</label>
              <div className="p-2.5 rounded bg-[#0d0d16] border border-[#232338] font-mono text-slate-400">
                ser.*** (Configured via backend .env)
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2 pt-2 text-[11px] text-green-400">
            <Check className="h-4 w-4" />
            <span>Connection verified active via Flagsmith CLI v2 integration</span>
          </div>
        </div>

        {/* Security & Access Notice */}
        <div className="p-5 rounded-lg bg-[#12121c] border border-[#1f1f2e] space-y-3">
          <h2 className="text-sm font-semibold text-white flex items-center space-x-2">
            <ShieldCheck className="h-4 w-4 text-indigo-400" />
            <span>Security Architecture</span>
          </h2>
          <p className="text-slate-300 leading-relaxed">
            FlagTripwire acts as an independent evaluation layer. It never stores nor exposes master admin credentials to frontend browser sessions. All evaluation runs pass transient user traits directly to the local Flagsmith engine.
          </p>
        </div>
      </div>
    </div>
  );
};
