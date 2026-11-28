import React, { useEffect, useState } from 'react';
import { EvaluationMatrix, fetchMatrix } from '../lib/api';
import { Grid3X3, Check, X, Info } from 'lucide-react';

export const FlagMatrix: React.FC = () => {
  const [matrix, setMatrix] = useState<EvaluationMatrix | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMatrix = async () => {
    try {
      const data = await fetchMatrix();
      setMatrix(data.matrix);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMatrix();
  }, []);

  if (loading) {
    return <div className="p-8 text-slate-500 text-sm">Loading flag matrix...</div>;
  }

  if (!matrix) {
    return <div className="p-8 text-slate-500 text-sm">No matrix data available.</div>;
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="pb-4 border-b border-[#1f1f2e]">
        <h1 className="text-xl font-bold text-white flex items-center space-x-2">
          <Grid3X3 className="h-5 w-5 text-violet-400" />
          <span>Flag Matrix</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Real-time evaluation grid comparing resolved feature flags across all defined test personas.
        </p>
      </div>

      {/* Matrix Table */}
      <div className="overflow-x-auto rounded-lg border border-[#1f1f2e] bg-[#12121c]">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#1f1f2e] bg-[#0f0f18]">
              <th className="py-3 px-4 font-semibold text-slate-300 w-56 sticky left-0 bg-[#0f0f18] z-10 border-r border-[#1f1f2e]">
                Persona / Trait Cohort
              </th>
              {matrix.features.map((feat) => (
                <th key={feat} className="py-3 px-4 font-semibold text-slate-300 min-w-36">
                  <div className="font-mono text-violet-300">{feat}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#181824]">
            {matrix.personas.map((persona) => {
              const row = matrix.cells[persona.identity] || {};
              return (
                <tr key={persona.identity} className="hover:bg-[#151522] transition-colors">
                  <td className="py-3 px-4 sticky left-0 bg-[#12121c] border-r border-[#1f1f2e] z-10">
                    <div className="font-semibold text-white">{persona.name}</div>
                    <code className="text-[10px] text-slate-500 font-mono">{persona.identity}</code>
                  </td>

                  {matrix.features.map((feat) => {
                    const flag = row[feat];
                    const isEnabled = flag ? flag.enabled : false;

                    return (
                      <td key={feat} className="py-3 px-4">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${
                              isEnabled
                                ? 'bg-green-500/15 text-green-400 border-green-500/30'
                                : 'bg-[#181824] text-slate-500 border-[#262638]'
                            }`}
                          >
                            {isEnabled ? (
                              <>
                                <Check className="h-3 w-3" />
                                <span>ON</span>
                              </>
                            ) : (
                              <>
                                <X className="h-3 w-3" />
                                <span>OFF</span>
                              </>
                            )}
                          </span>

                          {flag?.reason && flag.reason !== 'DEFAULT' && (
                            <span
                              title={flag.reason}
                              className="text-[10px] font-mono text-violet-400 max-w-28 truncate block"
                            >
                              {flag.reason.replace('TARGETING_MATCH; segment=', '')}
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Legend & Note */}
      <div className="p-4 rounded-lg bg-[#0e0e18] border border-[#1b1b2a] flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center space-x-4">
          <span className="font-semibold text-slate-300">Legend:</span>
          <span className="flex items-center space-x-1">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            <span>ON (Targeting rule applied)</span>
          </span>
          <span className="flex items-center space-x-1">
            <span className="h-2 w-2 rounded-full bg-slate-600" />
            <span>OFF (Default environment state)</span>
          </span>
        </div>
        <div className="text-[11px] font-mono text-slate-500">
          Source: live `flagsmith evaluate` CLI
        </div>
      </div>
    </div>
  );
};
