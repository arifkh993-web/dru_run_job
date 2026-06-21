'use client';

import { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

export default function DashboardPage() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch('/api/progress')
      .then((res) => res.json())
      .then(setData);
  }, []);

  if (!data) return <p className="text-slate-400">Loading your dashboard…</p>;

  const chartData = data.sessionScores.map((s, i) => ({
    name: `Session ${i + 1}`,
    score: s.avgScore,
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold mb-2">Your readiness</h1>
        <p className="text-5xl font-semibold text-amber-300">{data.readinessScore ?? '—'}%</p>
        <p className="text-slate-400 text-sm">
          Combined score from your latest skill match and interview performance.
        </p>
      </div>

      {chartData.length > 1 && (
        <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} domain={[0, 100]} />
              <Tooltip />
              <Line type="monotone" dataKey="score" stroke="#fbbf24" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div>
        <h2 className="text-lg font-medium mb-3">Your reports</h2>
        <ul className="space-y-2">
          {data.reports.map((r) => {
            const plan = data.planStats.find((p) => p.reportId === r.id);
            return (
              <li
                key={r.id}
                className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex items-center justify-between"
              >
                <div>
                  <p className="font-medium">{r.job_title || 'Untitled role'}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(r.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-amber-300 font-semibold">{r.match_score}% match</p>
                  {plan && (
                    <p className="text-xs text-slate-500">
                      {plan.done}/{plan.total} plan items done
                    </p>
                  )}
                </div>
              </li>
            );
          })}
          {data.reports.length === 0 && (
            <p className="text-slate-500 text-sm">No reports yet — run a skill gap analysis to get started.</p>
          )}
        </ul>
      </div>
    </div>
  );
}
