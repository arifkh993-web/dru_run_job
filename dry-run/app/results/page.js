'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

export default function ResultsPage() {
  const params = useSearchParams();
  const router = useRouter();
  const id = params.get('id');

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [creatingPlan, setCreatingPlan] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/gap-analysis?id=${id}`)
      .then((res) => res.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setData(d);
      });
  }, [id]);

  async function handleBuildPlan() {
    setCreatingPlan(true);
    await fetch('/api/learning-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reportId: id }),
    });
    router.push(`/learning-plan?reportId=${id}`);
  }

  if (error) return <p className="text-red-400">{error}</p>;
  if (!data) return <p className="text-slate-400">Loading your report…</p>;

  const { report, jobTitle, matchScore } = data;

  return (
    <div className="space-y-8">
      <section>
        <p className="text-sm text-slate-400 mb-1">{jobTitle || 'Target role'}</p>
        <div className="flex items-baseline gap-3">
          <h1 className="text-5xl font-semibold">{matchScore}%</h1>
          <span className="text-slate-400">match for this role</span>
        </div>
        <p className="text-slate-300 mt-3 max-w-2xl">{report.summary}</p>
      </section>

      <section className="grid md:grid-cols-3 gap-4">
        <SkillColumn title="Matched" tone="green" items={report.matchedSkills?.map((s) => s.skill)} />
        <SkillColumn title="Partial" tone="amber" items={report.partialSkills?.map((s) => s.skill)} />
        <SkillColumn title="Missing" tone="red" items={report.missingSkills?.map((s) => s.skill)} />
      </section>

      <section>
        <h2 className="text-lg font-medium mb-3">Recommended next steps</h2>
        <ul className="space-y-2">
          {report.missingSkills?.map((s, i) => (
            <li key={i} className="bg-slate-900 border border-slate-800 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">{s.skill}</span>
                <span className="text-xs uppercase tracking-wide text-slate-500">{s.priority} priority</span>
              </div>
              <p className="text-sm text-slate-400 mt-1">{s.resource}</p>
            </li>
          ))}
        </ul>
      </section>

      <button
        onClick={handleBuildPlan}
        disabled={creatingPlan}
        className="bg-amber-400 text-slate-950 font-medium px-5 py-2.5 rounded-lg hover:bg-amber-300 disabled:opacity-50"
      >
        {creatingPlan ? 'Building plan…' : 'Build my learning plan →'}
      </button>
    </div>
  );
}

function SkillColumn({ title, tone, items }) {
  const toneMap = {
    green: 'border-emerald-800 text-emerald-300',
    amber: 'border-amber-800 text-amber-300',
    red: 'border-red-800 text-red-300',
  };

  return (
    <div className={`bg-slate-900 border ${toneMap[tone]} rounded-lg p-4`}>
      <h3 className="font-medium mb-2">{title}</h3>
      {!items?.length && <p className="text-sm text-slate-500">None listed</p>}
      <ul className="text-sm space-y-1 text-slate-300">
        {items?.map((s, i) => (
          <li key={i}>• {s}</li>
        ))}
      </ul>
    </div>
  );
}
