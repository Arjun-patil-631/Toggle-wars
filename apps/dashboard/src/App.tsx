import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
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

  const loadStats = async () => {
    try {
      const data = await fetchStats();
      setStatsData(data);
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#09090e] text-slate-100 flex">
        {/* Left Sidebar */}
        <Sidebar />

        {/* Main Content Area */}
        <div className="flex-1 ml-64 flex flex-col min-h-screen">
          <Header
            flagsmithHealthy={statsData?.flagsmith.healthy ?? true}
            apiUrl={statsData?.flagsmith.apiUrl ?? 'http://localhost:8000'}
            lastEvaluatedAt={statsData?.lastEvaluatedAt ?? null}
            onRefresh={loadStats}
          />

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
  );
};
