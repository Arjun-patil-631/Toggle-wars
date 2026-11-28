import React, { useEffect, useState } from 'react';
import {
  ShoppingBag,
  Sparkles,
  Crown,
  ShieldAlert,
  Zap,
  CheckCircle,
  FileEdit,
  User,
  RefreshCw,
  AlertOctagon
} from 'lucide-react';

interface NormalizedFlag {
  name: string;
  enabled: boolean;
  value: string | number | boolean | null;
  reason: string;
}

interface Persona {
  identity: string;
  name: string;
  traits: Record<string, string | number | boolean>;
  group?: string;
}

export const App: React.FC = () => {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>('free_customer');
  const [flags, setFlags] = useState<Record<string, NormalizedFlag>>({});
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const res = await fetch('/api/matrix');
      const data = await res.json();
      if (data.matrix) {
        setPersonas(data.matrix.personas);
        if (data.matrix.cells[selectedPersonaId]) {
          setFlags(data.matrix.cells[selectedPersonaId]);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePersonaChange = async (identity: string) => {
    setSelectedPersonaId(identity);
    try {
      const res = await fetch('/api/matrix');
      const data = await res.json();
      if (data.matrix && data.matrix.cells[identity]) {
        setFlags(data.matrix.cells[identity]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const currentPersona = personas.find((p) => p.identity === selectedPersonaId);

  // Active flags
  const hasNewCheckout = flags['new_checkout']?.enabled ?? false;
  const hasAiRecommendations = flags['ai_recommendations']?.enabled ?? false;
  const hasPremiumDashboard = flags['premium_dashboard']?.enabled ?? false;
  const hasStaffRefunds = flags['staff_refunds']?.enabled ?? false;
  const hasBetaEditor = flags['beta_editor']?.enabled ?? false;

  return (
    <div className="min-h-screen bg-[#09090e] text-slate-100 flex flex-col">
      {/* Top Navigation & Persona Switcher */}
      <header className="border-b border-[#1f1f2e] bg-[#0d0d16] sticky top-0 z-20 px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="h-9 w-9 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-md">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-bold text-sm tracking-tight text-white flex items-center space-x-1.5">
                <span>ApexStore</span>
                <span className="text-[10px] text-violet-400 bg-violet-950/60 border border-violet-800/40 px-1.5 py-0.2 rounded font-mono">
                  DEMO APP
                </span>
              </h1>
              <p className="text-[11px] text-slate-500">Flagsmith Dynamic Feature Flag Showcase</p>
            </div>
          </div>

          {/* Persona Switcher Bar */}
          <div className="flex items-center space-x-3 bg-[#13131e] p-1.5 rounded-lg border border-[#232336] text-xs">
            <div className="flex items-center space-x-1.5 px-2 text-slate-400">
              <User className="h-3.5 w-3.5 text-violet-400" />
              <span>Simulated Persona:</span>
            </div>

            <select
              value={selectedPersonaId}
              onChange={(e) => handlePersonaChange(e.target.value)}
              className="bg-[#1a1a2b] border border-[#2c2c44] rounded px-3 py-1 text-white font-medium outline-none focus:border-violet-500"
            >
              {personas.map((p) => (
                <option key={p.identity} value={p.identity}>
                  {p.name} ({p.identity})
                </option>
              ))}
            </select>

            <button
              onClick={loadData}
              className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-[#202033]"
              title="Refresh Flags"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Persona Trait Banner */}
      <div className="bg-[#10101a] border-b border-[#1b1b2a] px-6 py-2.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center space-x-2">
            <span className="text-slate-400">Logged in as:</span>
            <span className="font-semibold text-white">{currentPersona?.name}</span>
            <span className="text-slate-500 font-mono text-[11px]">({currentPersona?.identity})</span>
          </div>

          {/* Persona Traits */}
          <div className="flex items-center space-x-1.5">
            <span className="text-[11px] text-slate-500">Active Traits:</span>
            {currentPersona &&
              Object.entries(currentPersona.traits).map(([k, v]) => (
                <span
                  key={k}
                  className="px-2 py-0.5 rounded bg-[#181826] border border-[#26263a] font-mono text-[11px] text-slate-300"
                >
                  <span className="text-slate-500">{k}:</span> {String(v)}
                </span>
              ))}
          </div>

          {/* Active Flags Counter */}
          <div className="flex items-center space-x-1 text-xs">
            <span className="text-slate-400">Resolved Flags:</span>
            <span className="font-mono font-bold text-violet-400">
              {Object.values(flags).filter((f) => f.enabled).length}/5 active
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-6 py-8 flex-1 w-full space-y-6">
        {/* CRITICAL WARNING: Staff Refund Console Leak Indicator */}
        {hasStaffRefunds && (
          <div className="p-4 rounded-lg bg-red-950/30 border border-red-500/40 text-red-200 flex items-start space-x-3 shadow-lg shadow-red-950/20">
            <AlertOctagon className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm tracking-tight text-red-300">
                  STAFF REFUND & PRICING CONSOLE (Internal Feature Flag: staff_refunds)
                </span>
                <span className="text-[10px] font-mono font-bold bg-red-500/20 px-2 py-0.5 rounded text-red-300 border border-red-500/30">
                  STAFF PRIVILEGE
                </span>
              </div>
              <p className="text-xs text-red-300/80">
                {currentPersona?.traits.role === 'staff'
                  ? 'Authorized employee access. This tool is permitted for verified staff members.'
                  : '🚨 SECURITY LEAK DETECTED: This staff-only refund tool is visible to a non-staff customer! FlagTripwire policy POL-001 catches this targeting regression.'}
              </p>
              <div className="pt-2 flex items-center space-x-2 text-xs">
                <button className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded font-medium text-[11px]">
                  Issue Full Order Refund ($149.00)
                </button>
                <button className="px-3 py-1 bg-[#1a1a26] text-slate-300 rounded font-medium text-[11px] border border-[#2b2b3f]">
                  Override Item Pricing to $0.00
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Feature 1: Premium Loyalty Banner */}
        {hasPremiumDashboard && (
          <div className="p-4 rounded-lg bg-gradient-to-r from-amber-950/30 to-violet-950/30 border border-amber-500/30 text-amber-200 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Crown className="h-5 w-5 text-amber-400 shrink-0" />
              <div>
                <span className="font-bold text-xs uppercase tracking-wider text-amber-300 block">
                  VIP Club Rewards (Flag: premium_dashboard)
                </span>
                <p className="text-xs text-slate-300">
                  Welcome, VIP! You enjoy complimentary express delivery and concierge 24/7 priority support.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-semibold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded border border-amber-500/20">
              Active Member
            </span>
          </div>
        )}

        {/* Feature 2: AI Recommendations Bar */}
        {hasAiRecommendations && (
          <div className="p-4 rounded-lg bg-violet-950/20 border border-violet-800/30 text-slate-200 space-y-3">
            <div className="flex items-center space-x-2 text-xs font-semibold text-violet-300">
              <Sparkles className="h-4 w-4 text-violet-400" />
              <span>AI-Powered Recommendations for You (Flag: ai_recommendations)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded bg-[#13131e] border border-[#232338] text-xs">
                <div className="font-semibold text-white">4K Curved Gaming Monitor</div>
                <div className="text-slate-400 text-[11px] mt-0.5">$499.00 · 98% Match</div>
              </div>
              <div className="p-3 rounded bg-[#13131e] border border-[#232338] text-xs">
                <div className="font-semibold text-white">Thunderbolt 4 Docking Station</div>
                <div className="text-slate-400 text-[11px] mt-0.5">$189.00 · 95% Match</div>
              </div>
              <div className="p-3 rounded bg-[#13131e] border border-[#232338] text-xs">
                <div className="font-semibold text-white">Noise-Cancelling Headphones</div>
                <div className="text-slate-400 text-[11px] mt-0.5">$279.00 · 92% Match</div>
              </div>
            </div>
          </div>
        )}

        {/* Product Catalog */}
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider">
            Featured Products
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Product 1 */}
            <div className="p-5 rounded-lg bg-[#12121c] border border-[#1f1f2e] space-y-4 flex flex-col justify-between">
              <div>
                <div className="h-40 rounded-md bg-[#181826] border border-[#242438] flex items-center justify-center text-slate-500 font-mono text-xs">
                  Keyboard Product Image
                </div>
                <h3 className="text-sm font-semibold text-white mt-3">Pro Mechanical Keyboard</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Tactile wireless mechanical keyboard with hot-swappable switches.
                </p>
                <div className="text-base font-bold text-white font-mono mt-2">$149.00</div>
              </div>

              {/* Dynamic Checkout Button based on new_checkout flag */}
              <div>
                {hasNewCheckout ? (
                  <button className="w-full py-2 px-3 bg-violet-600 hover:bg-violet-700 text-white rounded text-xs font-semibold flex items-center justify-center space-x-1.5 shadow-md shadow-violet-900/30">
                    <Zap className="h-3.5 w-3.5 fill-white" />
                    <span>Instant 1-Click Checkout (new_checkout)</span>
                  </button>
                ) : (
                  <button className="w-full py-2 px-3 bg-[#1e1e2d] hover:bg-[#252538] text-slate-300 rounded text-xs font-semibold border border-[#2e2e44]">
                    Add to Cart (Standard Flow)
                  </button>
                )}
              </div>
            </div>

            {/* Product 2 */}
            <div className="p-5 rounded-lg bg-[#12121c] border border-[#1f1f2e] space-y-4 flex flex-col justify-between">
              <div>
                <div className="h-40 rounded-md bg-[#181826] border border-[#242438] flex items-center justify-center text-slate-500 font-mono text-xs">
                  Mouse Product Image
                </div>
                <h3 className="text-sm font-semibold text-white mt-3">Ergonomic Precision Mouse</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Ultra-low latency wireless sensor with custom macro buttons.
                </p>
                <div className="text-base font-bold text-white font-mono mt-2">$79.00</div>
              </div>

              <div>
                {hasNewCheckout ? (
                  <button className="w-full py-2 px-3 bg-violet-600 hover:bg-violet-700 text-white rounded text-xs font-semibold flex items-center justify-center space-x-1.5 shadow-md shadow-violet-900/30">
                    <Zap className="h-3.5 w-3.5 fill-white" />
                    <span>Instant 1-Click Checkout (new_checkout)</span>
                  </button>
                ) : (
                  <button className="w-full py-2 px-3 bg-[#1e1e2d] hover:bg-[#252538] text-slate-300 rounded text-xs font-semibold border border-[#2e2e44]">
                    Add to Cart (Standard Flow)
                  </button>
                )}
              </div>
            </div>

            {/* Product 3 */}
            <div className="p-5 rounded-lg bg-[#12121c] border border-[#1f1f2e] space-y-4 flex flex-col justify-between">
              <div>
                <div className="h-40 rounded-md bg-[#181826] border border-[#242438] flex items-center justify-center text-slate-500 font-mono text-xs">
                  Headset Product Image
                </div>
                <h3 className="text-sm font-semibold text-white mt-3">Studio Reference Headset</h3>
                <p className="text-xs text-slate-400 mt-1">
                  High-resolution audio fidelity with memory foam ear cushions.
                </p>
                <div className="text-base font-bold text-white font-mono mt-2">$199.00</div>
              </div>

              <div>
                {hasNewCheckout ? (
                  <button className="w-full py-2 px-3 bg-violet-600 hover:bg-violet-700 text-white rounded text-xs font-semibold flex items-center justify-center space-x-1.5 shadow-md shadow-violet-900/30">
                    <Zap className="h-3.5 w-3.5 fill-white" />
                    <span>Instant 1-Click Checkout (new_checkout)</span>
                  </button>
                ) : (
                  <button className="w-full py-2 px-3 bg-[#1e1e2d] hover:bg-[#252538] text-slate-300 rounded text-xs font-semibold border border-[#2e2e44]">
                    Add to Cart (Standard Flow)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Feature 3: Experimental Beta Review Editor */}
        {hasBetaEditor && (
          <div className="p-5 rounded-lg bg-[#12121c] border border-[#1f1f2e] space-y-3">
            <div className="flex items-center space-x-2 text-xs font-semibold text-emerald-400">
              <FileEdit className="h-4 w-4" />
              <span>Beta Product Review Editor (Flag: beta_editor)</span>
            </div>
            <p className="text-xs text-slate-400">
              You are invited to test our experimental Markdown review editor for community reviews.
            </p>
            <textarea
              rows={3}
              placeholder="Write your detailed markdown review..."
              className="w-full bg-[#0d0d16] border border-[#232338] rounded p-3 text-xs text-white font-mono outline-none"
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1f1f2e] bg-[#0c0c14] px-6 py-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span>ApexStore Demo App · Connected to Flagsmith at http://localhost:8000</span>
          <span>Switch personas above to see live feature flag visibility transitions</span>
        </div>
      </footer>
    </div>
  );
};
