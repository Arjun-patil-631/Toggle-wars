import React, { useState } from 'react';
import { Play, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { triggerEvaluation } from '../lib/api';

interface HeaderProps {
  flagsmithHealthy: boolean;
  apiUrl: string;
  lastEvaluatedAt: string | null;
  onRefresh: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  flagsmithHealthy,
  apiUrl,
  lastEvaluatedAt,
  onRefresh
}) => {
  const [isRunning, setIsRunning] = useState(false);

  const handleRunEvaluation = async () => {
    setIsRunning(true);
    try {
      await triggerEvaluation();
      onRefresh();
    } catch (err) {
      alert(`Evaluation failed: ${(err as Error).message}`);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <header className="h-16 border-b border-[#1f1f2e] bg-[#0d0d16]/80 backdrop-blur sticky top-0 z-10 px-8 flex items-center justify-between">
      {/* Flagsmith Connection Status */}
      <div className="flex items-center space-x-3 text-xs">
        <div className="flex items-center space-x-2 px-2.5 py-1 rounded-full bg-[#141420] border border-[#232338]">
          <span
            className={`h-2 w-2 rounded-full ${
              flagsmithHealthy ? 'bg-green-500 animate-pulse' : 'bg-red-500'
            }`}
          />
          <span className="text-slate-300 font-medium">Flagsmith Core</span>
          <span className="text-slate-500 font-mono text-[11px]">({apiUrl})</span>
        </div>

        {lastEvaluatedAt && (
          <span className="text-slate-500 text-[11px] hidden md:inline">
            Last evaluated: {new Date(lastEvaluatedAt).toLocaleTimeString()}
          </span>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center space-x-3">
        <button
          onClick={onRefresh}
          className="p-2 text-slate-400 hover:text-white bg-[#141420] hover:bg-[#1a1a2c] border border-[#232338] rounded-md transition-colors"
          title="Refresh Data"
        >
          <RefreshCw className="h-4 w-4" />
        </button>

        <button
          onClick={handleRunEvaluation}
          disabled={isRunning}
          className="flex items-center space-x-2 px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-md shadow-md shadow-violet-900/30 transition-all disabled:opacity-50"
        >
          {isRunning ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Play className="h-3.5 w-3.5 fill-white" />
          )}
          <span>{isRunning ? 'Evaluating...' : 'Run Test Suite'}</span>
        </button>
      </div>
    </header>
  );
};
