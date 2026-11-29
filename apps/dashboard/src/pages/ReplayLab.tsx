import React, { useEffect, useState } from 'react';
import {
  fetchRun,
  fetchRuns,
  ReplayComparisonResult,
  replayRun,
  TestRunRecord,
  TestRunSummary,
  triggerEvaluation
} from '../lib/api';
import {
  RotateCcw,
  Play,
  Info,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers
} from 'lucide-react';

export const ReplayLab: React.FC = () => {
  const [runs, setRuns] = useState<TestRunSummary[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string>('');
  const [selectedRun, setSelectedRun] = useState<TestRunRecord | null>(null);
  const [replayResult, setReplayResult] = useState<ReplayComparisonResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [replaying, setReplaying] = useState(false);
  const [recordingNew, setRecordingNew] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadRuns = async (preferredId?: string) => {
    try {
      const data = await fetchRuns();
      setRuns(data.runs);
      const targetId = preferredId || selectedRunId || data.runs[0]?.id || '';
      if (targetId) {
        setSelectedRunId(targetId);
        const detail = await fetchRun(targetId);
        setSelectedRun(detail.run);
      } else {
        setSelectedRun(null);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRuns();
  }, []);

  const handleSelectRun = async (id: string) => {
    setSelectedRunId(id);
    setReplayResult(null);
    setError(null);
    try {
      const detail = await fetchRun(id);
      setSelectedRun(detail.run);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleRecordRun = async () => {
    setRecordingNew(true);
    setError(null);
    try {
      const res = await triggerEvaluation() as unknown as { runId?: string };
      await loadRuns(res.runId);
    } catch (err) {
      setError(`Evaluation failed: ${(err as Error).message}`);
    } finally {
      setRecordingNew(false);
    }
  };

  const handleReplay = async () => {
    if (!selectedRunId) return;
    setReplaying(true);
    setError(null);
    try {
      const data = await replayRun(selectedRunId);
      setReplayResult(data.comparison);
    } catch (err) {
      setError(`Replay failed: ${(err as Error).message}`);
    } finally {
      setReplaying(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-slate-500 text-sm">Loading Replay Lab...</div>;
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-[#1f1f2e] gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-2">
            <RotateCcw className="h-5 w-5 text-violet-400" />
            <span>Replay Lab</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Re-run historical persona identities and traits against the currently configured Flagsmith environment to inspect drift.
          </p>
        </div>

        <button
          onClick={handleRecordRun}
          disabled={recordingNew}
          className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-[#161622] hover:bg-[#1f1f30] border border-[#26263a] text-slate-200 text-xs font-semibold rounded transition-colors disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5 text-violet-400" />
          <span>{recordingNew ? 'Recording...' : 'Record New Run'}</span>
        </button>
      </div>

      {/* Explicit Replay Semantics Notice */}
      <div className="p-3.5 rounded-lg bg-indigo-950/20 border border-indigo-800/30 text-xs text-indigo-200 flex items-start space-x-3">
        <Info className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-indigo-100">Input Replay vs. Flagsmith Config Restoration: </span>
          <span className="text-indigo-200/80">
            Replay Lab re-evaluates the exact saved persona identities and transient traits against your{' '}
            <strong>current</strong> Flagsmith environment. It never restores or mutates historical Flagsmith flags or segment rules.
          </span>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-red-950/20 border border-red-900/30 text-xs text-red-300 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-200 font-bold text-sm">×</button>
        </div>
      )}

      {runs.length === 0 ? (
        <div className="p-8 rounded-lg bg-[#12121c] border border-[#1f1f2e] text-center space-y-3">
          <Clock className="h-8 w-8 text-slate-500 mx-auto" />
          <p className="text-sm font-semibold text-white">No recorded test runs yet</p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Run an evaluation via the Dashboard ("Run Evaluation" / "Record New Run") or CLI (`npx flagtripwire test`) to capture real test runs for replay.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Previous Runs List */}
          <div className="lg:col-span-1 space-y-2">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1">
              Recorded Runs ({runs.length})
            </div>
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {runs.map((r) => {
                const isSelected = r.id === selectedRunId;
                return (
                  <button
                    key={r.id}
                    onClick={() => handleSelectRun(r.id)}
                    className={`w-full text-left p-3 rounded-lg border text-xs transition-colors ${
                      isSelected
                        ? 'bg-violet-600/15 border-violet-500/40 text-white'
                        : 'bg-[#12121c] border-[#1f1f2e] text-slate-300 hover:bg-[#161624]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-[11px] text-violet-300">{r.id}</span>
                      <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-[#181826] border border-[#26263a] text-slate-400">
                        {r.source}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {new Date(r.createdAt).toLocaleString()}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                      <span>{r.personaCount} personas · {r.featureCount} flags</span>
                      <span className={r.failedPolicies > 0 ? 'text-red-400 font-semibold' : 'text-green-400'}>
                        {r.passedPolicies}✓ / {r.failedPolicies}✗
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Run Inspector & Replay Results */}
          <div className="lg:col-span-2 space-y-5">
            {selectedRun && (
              <div className="p-5 rounded-lg bg-[#12121c] border border-[#1f1f2e] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-violet-400 font-semibold">{selectedRun.id}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Environment: <span className="font-mono text-slate-200">{selectedRun.environment}</span> · Recorded{' '}
                      {new Date(selectedRun.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <button
                    onClick={handleReplay}
                    disabled={replaying}
                    className="px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-semibold rounded flex items-center space-x-1.5 shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{replaying ? 'Replaying...' : 'Replay Against Current Flagsmith'}</span>
                  </button>
                </div>

                {/* Saved Persona Inputs */}
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center space-x-1.5">
                    <Layers className="h-3.5 w-3.5 text-slate-500" />
                    <span>Saved Persona Inputs ({selectedRun.personas.length})</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedRun.personas.map((p) => (
                      <div key={p.identity} className="p-2.5 rounded bg-[#0e0e18] border border-[#1d1d2d] text-xs">
                        <div className="font-semibold text-white">{p.name} <span className="font-mono text-[10px] text-slate-500">({p.identity})</span></div>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {Object.entries(p.traits).map(([k, v]) => (
                            <span key={k} className="px-1.5 py-0.5 rounded bg-[#181826] text-[10px] font-mono text-slate-300">
                              {k}={String(v)}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Replay Diff Output */}
            {replayResult && (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-lg border text-xs flex items-center space-x-3 ${
                    replayResult.hasChanges
                      ? 'bg-amber-950/20 border-amber-800/40 text-amber-200'
                      : 'bg-green-950/20 border-green-900/40 text-green-300'
                  }`}
                >
                  {replayResult.hasChanges ? (
                    <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5 text-green-400 shrink-0" />
                  )}
                  <div>
                    <p className="font-bold text-sm">
                      {replayResult.hasChanges
                        ? `${replayResult.totalChanges} Feature State Change(s) Detected Since Original Run`
                        : 'Replay Identical — All Feature Evaluations Match Original Run'}
                    </p>
                    <p className="text-[11px] opacity-80 mt-0.5">
                      Replayed at {new Date(replayResult.replayedAt).toLocaleString()} against {replayResult.currentEnvironment}
                    </p>
                  </div>
                </div>

                {/* Changed Feature States */}
                {replayResult.changes.length > 0 && (
                  <div className="rounded-lg border border-[#1f1f2e] bg-[#12121c] overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#0f0f18] border-b border-[#1f1f2e] text-xs font-semibold text-white">
                      Changed Feature States
                    </div>
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#1f1f2e] text-slate-400">
                          <th className="py-2 px-4">Persona</th>
                          <th className="py-2 px-4">Flag</th>
                          <th className="py-2 px-4">Change</th>
                          <th className="py-2 px-4">Original</th>
                          <th className="py-2 px-4">Current</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#181824]">
                        {replayResult.changes.map((c, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5 px-4">
                              <div className="font-semibold text-white">{c.personaName}</div>
                              <div className="text-[10px] text-slate-500 font-mono">{c.personaIdentity}</div>
                            </td>
                            <td className="py-2.5 px-4 font-mono text-violet-400 font-semibold">{c.flagName}</td>
                            <td className="py-2.5 px-4">
                              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                {c.changeType}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 font-mono text-slate-400">{String(c.originalEnabled)}</td>
                            <td className="py-2.5 px-4 font-mono font-bold text-amber-300">{String(c.currentEnabled)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Original vs Current Matrix Comparison */}
                <div className="rounded-lg border border-[#1f1f2e] bg-[#12121c] overflow-x-auto">
                  <div className="px-4 py-2.5 bg-[#0f0f18] border-b border-[#1f1f2e] text-xs font-semibold text-white">
                    Original vs. Current Evaluation Results
                  </div>
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#1f1f2e] text-slate-400">
                        <th className="py-2 px-4">Persona</th>
                        {replayResult.currentMatrix.features.map((f) => (
                          <th key={f} className="py-2 px-4 font-mono text-violet-300">{f}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#181824]">
                      {replayResult.originalMatrix.personas.map((p) => (
                        <tr key={p.identity}>
                          <td className="py-2.5 px-4 font-semibold text-white">{p.name}</td>
                          {replayResult.currentMatrix.features.map((f) => {
                            const orig = replayResult.originalMatrix.cells[p.identity]?.[f];
                            const curr = replayResult.currentMatrix.cells[p.identity]?.[f];
                            const changed = orig?.enabled !== curr?.enabled;
                            return (
                              <td key={f} className="py-2.5 px-4 font-mono text-[11px]">
                                <div className={changed ? 'text-amber-300 font-bold' : 'text-slate-300'}>
                                  {orig ? (orig.enabled ? 'ON' : 'OFF') : '—'} → {curr ? (curr.enabled ? 'ON' : 'OFF') : '—'}
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
