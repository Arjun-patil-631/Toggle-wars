import React, { useEffect, useState } from 'react';
import {
  BaselineSummary,
  compareBaseline,
  fetchBaselines,
  RegressionComparison,
  saveBaseline
} from '../lib/api';
import { GitCompare, Plus, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';

export const RegressionWatch: React.FC = () => {
  const [baselines, setBaselines] = useState<BaselineSummary[]>([]);
  const [selectedBaselineId, setSelectedBaselineId] = useState<string>('');
  const [comparison, setComparison] = useState<RegressionComparison | null>(null);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newBaselineName, setNewBaselineName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const loadBaselines = async () => {
    try {
      const data = await fetchBaselines();
      setBaselines(data.baselines);
      if (data.baselines.length > 0 && !selectedBaselineId) {
        setSelectedBaselineId(data.baselines[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBaselines();
  }, []);

  const handleRunComparison = async (idToCompare?: string) => {
    const targetId = idToCompare || selectedBaselineId;
    if (!targetId) return;

    setComparing(true);
    setError(null);
    try {
      const data = await compareBaseline(targetId);
      setComparison(data.comparison);
    } catch (err) {
      setError(`Comparison failed: ${(err as Error).message}`);
    } finally {
      setComparing(false);
    }
  };

  const handleSaveSnapshot = async () => {
    const name = newBaselineName.trim() || undefined;
    setSaving(true);
    setSaveSuccess(false);
    setError(null);
    try {
      await saveBaseline(name);
      setNewBaselineName('');
      await loadBaselines();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      setError(`Save failed: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-slate-500 text-sm">Loading regression watch...</div>;
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-[#1f1f2e] gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center space-x-2">
            <GitCompare className="h-5 w-5 text-violet-400" />
            <span>Regression Watch</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Compare live Flagsmith feature evaluations against recorded baselines to catch unintentional changes.
          </p>
        </div>

        {/* Save Baseline Input */}
        <div className="flex items-center space-x-2">
          <input
            type="text"
            placeholder="Baseline name (optional)"
            value={newBaselineName}
            onChange={(e) => setNewBaselineName(e.target.value)}
            className="bg-[#12121c] border border-[#232338] text-xs px-3 py-1.5 rounded text-white outline-none focus:border-violet-500"
          />
          <button
            onClick={handleSaveSnapshot}
            disabled={saving}
            className="flex items-center space-x-1 px-3 py-1.5 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-xs font-semibold rounded transition-colors shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving...' : 'Save Baseline'}</span>
          </button>
        </div>
      </div>

      {/* Inline feedback banners */}
      {saveSuccess && (
        <div className="p-3 rounded-md bg-green-950/20 border border-green-900/30 text-xs text-green-300 flex items-center space-x-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Baseline saved successfully!</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-md bg-red-950/20 border border-red-900/30 text-xs text-red-300 flex items-center justify-between space-x-2">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-red-400 hover:text-red-200 font-bold text-sm leading-none">×</button>
        </div>
      )}

      {/* Baseline Selector & Compare Trigger */}
      <div className="p-5 rounded-lg bg-[#12121c] border border-[#1f1f2e] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3 text-xs">
          <span className="text-slate-400 font-semibold">Select Baseline:</span>
          {baselines.length === 0 ? (
            <span className="text-slate-500 italic">No baselines saved yet — save one above first.</span>
          ) : (
            <select
              value={selectedBaselineId}
              onChange={(e) => setSelectedBaselineId(e.target.value)}
              className="bg-[#0e0e18] border border-[#26263a] rounded px-3 py-1.5 text-white font-mono text-xs outline-none"
            >
              {baselines.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name ? `${b.name} (${b.id})` : b.id} - {new Date(b.createdAt).toLocaleDateString()}
                </option>
              ))}
            </select>
          )}
        </div>

        <button
          onClick={() => handleRunComparison()}
          disabled={comparing || !selectedBaselineId}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded shadow transition-all disabled:opacity-50"
        >
          {comparing ? 'Comparing...' : 'Compare Against Current State'}
        </button>
      </div>

      {/* Comparison Results */}
      {comparison && (
        <div className="space-y-4">
          <div
            className={`p-4 rounded-lg border flex items-center justify-between text-xs ${
              comparison.hasRegressions
                ? 'bg-red-950/20 border-red-900/40 text-red-200'
                : 'bg-green-950/20 border-green-900/40 text-green-300'
            }`}
          >
            <div className="flex items-center space-x-3">
              {comparison.hasRegressions ? (
                <AlertTriangle className="h-5 w-5 text-red-400 shrink-0" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-green-400 shrink-0" />
              )}
              <div>
                <p className="font-bold text-sm">
                  {comparison.hasRegressions
                    ? `${comparison.totalDiffs} Regressions Detected!`
                    : 'Zero Regressions — State Matches Baseline Exactly!'}
                </p>
                <p className="text-[11px] opacity-80 mt-0.5">
                  Compared baseline {comparison.baselineId} against live Flagsmith evaluation.
                </p>
              </div>
            </div>
          </div>

          {/* Diffs Table */}
          {comparison.diffs.length > 0 && (
            <div className="rounded-lg border border-[#1f1f2e] bg-[#12121c] overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#0f0f18] border-b border-[#1f1f2e] text-slate-400 font-semibold">
                    <th className="py-2.5 px-4">Persona</th>
                    <th className="py-2.5 px-4">Flag</th>
                    <th className="py-2.5 px-4">Change Type</th>
                    <th className="py-2.5 px-4">Baseline State</th>
                    <th className="py-2.5 px-4">Current State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#181824]">
                  {comparison.diffs.map((diff, i) => (
                    <tr key={i} className="hover:bg-[#151522]">
                      <td className="py-2.5 px-4">
                        <span className="font-semibold text-white">{diff.personaName}</span>
                        <span className="text-[10px] text-slate-500 font-mono block">
                          {diff.personaIdentity}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-violet-400 font-semibold">
                        {diff.flagName}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          {diff.changeType}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-slate-400 font-mono">
                        {String(diff.baselineEnabled)}
                      </td>
                      <td className="py-2.5 px-4 font-bold font-mono">
                        <span className={diff.currentEnabled ? 'text-red-300' : 'text-green-300'}>
                          {String(diff.currentEnabled)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
