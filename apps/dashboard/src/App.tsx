import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Overview } from './pages/Overview';
import { PersonaStudio } from './pages/PersonaStudio';
import { FlagMatrix } from './pages/FlagMatrix';
import { Policies } from './pages/Policies';
import { RegressionWatch } from './pages/RegressionWatch';
import { ReplayLab } from './pages/ReplayLab';
import { CIIntegration } from './pages/CIIntegration';
import { Settings } from './pages/Settings';
import { fetchStats, StatsResponse } from './lib/api';

export const App: React.FC = () => {
  const [statsData, setStatsData] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadStats = async () => {
    setLoading(true);
    setApiError(null);
    try {
      const data = await fetchStats();
      setStatsData(data);
    } catch (err) {
      console.error('Failed to load stats:', err);
      setApiError((err as Error).message || 'Failed to connect to API server');
      setStatsData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <div className="min-h-screen bg-[#09090e] text-slate-100 flex">
          {/* Left Sidebar */}
          <Sidebar />

          {/* Main Content Area */}
          <div className="flex-1 ml-64 flex flex-col min-h-screen">
            <Header
              flagsmithHealthy={statsData?.flagsmith?.healthy ?? false}
              apiUrl={statsData?.flagsmith?.apiUrl ?? 'http://localhost:8000'}
              lastEvaluatedAt={statsData?.lastEvaluatedAt ?? null}
              onRefresh={loadStats}
            />

            {apiError && (
              <div className="mx-8 mt-6 p-4 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 flex items-start justify-between shadow-lg">
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-semibold">FlagTripwire API Connection Error</div>
                    <div className="text-xs text-red-300/90 mt-0.5">{apiError}</div>
                  </div>
                </div>
                <button
                  onClick={loadStats}
                  className="px-3 py-1 bg-red-900/60 hover:bg-red-800/80 border border-red-500/30 rounded text-xs text-white flex items-center space-x-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
                  <span>Retry</span>
                </button>
              </div>
            )}

            <main className="flex-1 p-8 overflow-y-auto">
              <Routes>
                <Route path="/" element={<Overview />} />
                <Route path="/personas" element={<PersonaStudio />} />
                <Route path="/matrix" element={<FlagMatrix />} />
                <Route path="/policies" element={<Policies />} />
                <Route path="/regression" element={<RegressionWatch />} />
                <Route path="/replay" element={<ReplayLab />} />
                <Route path="/replay-lab" element={<ReplayLab />} />
                <Route path="/ci" element={<CIIntegration />} />
                <Route path="/settings" element={<Settings />} />
              </Routes>
            </main>
          </div>
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  );
};
