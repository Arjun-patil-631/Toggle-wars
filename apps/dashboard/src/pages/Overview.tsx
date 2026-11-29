import React, { useEffect, useState } from 'react';
import { fetchStats, StatsResponse, triggerEvaluation } from '../lib/api';
import {
  ShieldCheck,
  ShieldAlert,
  Users,
  Grid3X3,
  GitCompare,
  ArrowUpRight,
  Play,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const Overview: React.FC = () => {
  const [data, setData] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const stats = await fetchStats();
      setData(stats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRunEvaluation = async () => {
    setEvaluating(true);
    setEvalError(null);
    try {
      await triggerEvaluation();
      await loadData();
    } catch (err) {
      setEvalError((err as Error).message);
    } finally {
      setEvaluating(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-500 text-sm">
        Loading overview metrics...
      </div>
    );
  }

  const stats = data?.stats;
  const isEvaluated = data?.evaluated ?? false;
  const isHealthy = isEvaluated && stats ? stats.failedPolicies === 0 : false;

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Top Welcome & Mission Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-[#1f1f2e] gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center space-x-3">
            <span>Evaluation & Safety Overview</span>
            <span
              className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
                !isEvaluated
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                  : isHealthy
                  ? 'bg-green-500/10 text-green-400 border-green-500/20'
                  : 'bg-red-500/10 text-red-400 border-red-500/20'
              }`}
            >
              {!isEvaluated
                ? 'Not Evaluated'
                : isHealthy
                ? 'All Systems Guarded'
                : `${stats?.failedPolicies} Policy Violations`}
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Validating feature-flag targeting across hypothetical customer personas on self-hosted Flagsmith.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to="/matrix"
            className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-[#161622] hover:bg-[#1f1f30] border border-[#26263a] text-slate-200 transition-colors flex items-center space-x-1.5"
          >
            <span>View Flag Matrix</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
          </Link>
          <button
            onClick={handleRunEvaluation}
            disabled={evaluating}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white transition-colors flex items-center space-x-1.5"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{evaluating ? 'Evaluating...' : 'Run Evaluation'}</span>
          </button>
        </div>
      </div>

      {/* Evaluation Error Banner if triggered */}
      {evalError && (
        <div className="p-3.5 rounded-md bg-red-950/25 border border-red-900/40 text-xs text-red-300 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
            <span>Evaluation trigger error: {evalError}</span>
          </div>
          <button onClick={() => setEvalError(null)} className="text-red-400 hover:text-red-200 font-bold text-sm">×</button>
        </div>
      )}

      {/* Primary KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Discovered Flags */}
        <div className="p-5 rounded-lg bg-[#12121c] border border-[#1f1f2e] space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Discovered Flags</span>
            <Grid3X3 className="h-4 w-4 text-violet-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-white font-mono">{stats?.totalFlags ?? 0}</span>
            <span className="text-[11px] text-slate-500">Flagsmith features</span>
          </div>
        </div>

        {/* Personas Evaluated */}
        <div className="p-5 rounded-lg bg-[#12121c] border border-[#1f1f2e] space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Customer Personas</span>
            <Users className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-white font-mono">{stats?.totalPersonas ?? 0}</span>
            <span className="text-[11px] text-slate-500">transient cohorts</span>
          </div>
        </div>

        {/* Policy Pass Rate */}
        <div className="p-5 rounded-lg bg-[#12121c] border border-[#1f1f2e] space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Policy Pass Rate</span>
            {!isEvaluated ? (
              <ShieldAlert className="h-4 w-4 text-amber-400" />
            ) : isHealthy ? (
              <ShieldCheck className="h-4 w-4 text-green-400" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-red-400" />
            )}
          </div>
          <div className="flex items-baseline space-x-2">
            <span
              className={`text-2xl font-bold font-mono ${
                !isEvaluated
                  ? 'text-amber-400'
                  : isHealthy
                  ? 'text-green-400'
                  : 'text-red-400'
              }`}
            >
              {isEvaluated && stats?.passRate !== null && stats?.passRate !== undefined
                ? `${stats.passRate}%`
                : 'Not Evaluated'}
            </span>
            <span className="text-[11px] text-slate-500">
              {isEvaluated
                ? `${stats?.passedPolicies}/${stats?.totalPolicies} rules passed`
                : `${stats?.totalPolicies ?? 0} rules pending`}
            </span>
          </div>
        </div>

        {/* Saved Baselines */}
        <div className="p-5 rounded-lg bg-[#12121c] border border-[#1f1f2e] space-y-3">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-medium">Recorded Baselines</span>
            <GitCompare className="h-4 w-4 text-amber-400" />
          </div>
          <div className="flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-white font-mono">{stats?.totalBaselines ?? 0}</span>
            <span className="text-[11px] text-slate-500">regression snapshots</span>
          </div>
        </div>
      </div>

      {/* Policy Violations / Health Status Card */}
      <div className="rounded-lg bg-[#12121c] border border-[#1f1f2e] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <h2 className="text-sm font-semibold text-white">Latest Policy Health</h2>
            {stats && stats.criticalViolations > 0 && (
              <span className="text-[11px] font-bold text-red-400 bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20">
                {stats.criticalViolations} CRITICAL
              </span>
            )}
          </div>
          <Link to="/policies" className="text-xs text-violet-400 hover:text-violet-300 font-medium">
            Explore All Policies →
          </Link>
        </div>

        {!isEvaluated ? (
          <div className="p-4 rounded-md bg-amber-950/15 border border-amber-900/30 text-xs text-amber-300 flex items-center space-x-3">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            <div>
              <p className="font-semibold">No evaluation has been run yet.</p>
              <p className="text-slate-400 text-[11px] mt-0.5">
                Click "Run Evaluation" above to evaluate all personas against Flagsmith and enforce policies.
              </p>
            </div>
          </div>
        ) : data?.latestViolations && data.latestViolations.length > 0 ? (
          <div className="space-y-2.5">
            {data.latestViolations.map((v, i) => (
              <div
                key={i}
                className="p-3.5 rounded-md bg-red-950/20 border border-red-900/30 text-xs flex items-start space-x-3"
              >
                <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-red-200">
                      [{v.severity.toUpperCase()}] {v.policyId}: {v.policyName}
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      Target: {v.personaName} ({v.personaIdentity})
                    </span>
                  </div>
                  <p className="text-slate-300">{v.explanation}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-4 rounded-md bg-green-950/15 border border-green-900/30 text-xs text-green-300 flex items-center space-x-3">
            <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0" />
            <div>
              <p className="font-semibold">All policy rules are satisfied!</p>
              <p className="text-slate-400 text-[11px] mt-0.5">
                No unauthorized feature flag leakage detected across any persona cohort.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Quick Walkthrough Guidance */}
      <div className="rounded-lg bg-gradient-to-r from-violet-950/20 to-indigo-950/10 border border-violet-900/30 p-6 space-y-3">
        <h3 className="text-sm font-semibold text-violet-200">How FlagTripwire Protects Flagsmith</h3>
        <p className="text-xs text-slate-300 leading-relaxed max-w-4xl">
          Traditional tests mock feature flags. FlagTripwire calls the real Flagsmith evaluation engine via the official CLI with transient traits. When targeting rules change in Flagsmith, FlagTripwire detects if customers receive internal features (e.g. staff refunds) or premium capabilities before your app deploys.
        </p>
        <div className="pt-2 flex flex-wrap gap-2 text-[11px]">
          <span className="bg-[#181826] px-2.5 py-1 rounded text-slate-300 border border-[#2b2b3f]">
            1. Define hypothetical personas in YAML
          </span>
          <span className="bg-[#181826] px-2.5 py-1 rounded text-slate-300 border border-[#2b2b3f]">
            2. Run live CLI evaluation
          </span>
          <span className="bg-[#181826] px-2.5 py-1 rounded text-slate-300 border border-[#2b2b3f]">
            3. Enforce policy assertions
          </span>
          <span className="bg-[#181826] px-2.5 py-1 rounded text-slate-300 border border-[#2b2b3f]">
            4. Detect regression diffs
          </span>
        </div>
      </div>
    </div>
  );
};
