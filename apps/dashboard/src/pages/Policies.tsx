import React, { useEffect, useState } from 'react';
import { fetchPolicies, PolicyResult, PolicySuiteResult } from '../lib/api';
import { ShieldCheck, ShieldAlert, AlertTriangle, CheckCircle2, ChevronDown, ChevronRight } from 'lucide-react';

export const Policies: React.FC = () => {
  const [policies, setPolicies] = useState<PolicyResult['policy'][]>([]);
  const [suiteResult, setSuiteResult] = useState<PolicySuiteResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedPolicyId, setExpandedPolicyId] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const data = await fetchPolicies();
      setPolicies(data.policies);
      setSuiteResult(data.latestResult);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return <div className="p-8 text-slate-500 text-sm">Loading policies...</div>;
  }

  const violationsByPolicy = new Map<string, typeof suiteResult extends null ? never : NonNullable<typeof suiteResult>['allViolations']>();
  if (suiteResult?.allViolations) {
    for (const v of suiteResult.allViolations) {
      const list = violationsByPolicy.get(v.policyId) || [];
      list.push(v);
      violationsByPolicy.set(v.policyId, list);
    }
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="pb-4 border-b border-[#1f1f2e]">
        <h1 className="text-xl font-bold text-white flex items-center space-x-2">
          <ShieldAlert className="h-5 w-5 text-violet-400" />
          <span>Policy Engine</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Enforce assertion rules on trait-matched cohorts to catch flag leakage before deployment.
        </p>
      </div>

      {/* Policy List */}
      <div className="space-y-3">
        {policies.map((policy) => {
          const violations = violationsByPolicy.get(policy.id) || [];
          const isFailing = violations.length > 0;
          const isExpanded = expandedPolicyId === policy.id;

          return (
            <div
              key={policy.id}
              className={`rounded-lg border transition-all bg-[#12121c] ${
                isFailing
                  ? 'border-red-900/40 bg-red-950/10'
                  : 'border-[#1f1f2e] hover:border-[#2b2b3f]'
              }`}
            >
              {/* Policy Header Bar */}
              <div
                onClick={() => setExpandedPolicyId(isExpanded ? null : policy.id)}
                className="p-4 flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center space-x-3">
                  {isFailing ? (
                    <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-green-400 shrink-0" />
                  )}

                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-white">{policy.id}</span>
                      <span className="text-xs text-slate-300 font-medium">{policy.name}</span>
                      <span
                        className={`text-[10px] font-bold uppercase px-1.5 py-0.2 rounded border ${
                          policy.severity === 'critical'
                            ? 'bg-red-500/15 text-red-400 border-red-500/30'
                            : policy.severity === 'high'
                            ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                            : 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                        }`}
                      >
                        {policy.severity}
                      </span>
                    </div>
                    {policy.description && (
                      <p className="text-[11px] text-slate-400 mt-0.5">{policy.description}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded ${
                      isFailing ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'
                    }`}
                  >
                    {isFailing ? `${violations.length} VIOLATION` : 'PASS'}
                  </span>
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  )}
                </div>
              </div>

              {/* Expanded Details */}
              {isExpanded && (
                <div className="p-4 pt-0 border-t border-[#1a1a28] mt-2 space-y-4 text-xs">
                  {/* Rule details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                    <div className="p-3 rounded bg-[#0d0d16] border border-[#1e1e2d]">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                        When Condition (Traits Match)
                      </span>
                      <pre className="text-[11px] text-violet-300 font-mono">
                        {JSON.stringify(policy.when, null, 2)}
                      </pre>
                    </div>

                    <div className="p-3 rounded bg-[#0d0d16] border border-[#1e1e2d]">
                      <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                        Assert Expectation (Flags)
                      </span>
                      <pre className="text-[11px] text-indigo-300 font-mono">
                        {JSON.stringify(policy.assert, null, 2)}
                      </pre>
                    </div>
                  </div>

                  {/* Violations List */}
                  {violations.length > 0 && (
                    <div className="space-y-2 mt-2">
                      <span className="text-[10px] uppercase font-bold text-red-400 block">
                        Detected Violations
                      </span>
                      {violations.map((v, i) => (
                        <div
                          key={i}
                          className="p-3 rounded bg-red-950/20 border border-red-900/40 text-[11px] text-red-200"
                        >
                          {v.explanation}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
