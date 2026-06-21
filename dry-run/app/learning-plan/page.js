'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

export default function LearningPlanPage() {
  const params = useSearchParams();
  const reportId = params.get('reportId');
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!reportId) return;
    fetch(`/api/learning-plan?reportId=${reportId}`)
      .then((res) => res.json())
      .then((d) => setItems(d.items || []));
  }, [reportId]);

  async function toggleStatus(item) {
    const newStatus = item.status === 'done' ? 'todo' : 'done';
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, status: newStatus } : i)));
    await fetch('/api/learning-plan', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: item.id, status: newStatus }),
    });
  }

  const doneCount = items.filter((i) => i.status === 'done').length;
  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold mb-2">Your learning plan</h1>
        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
          <div className="h-full bg-amber-400" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-sm text-slate-400 mt-1">
          {doneCount} of {items.length} done
        </p>
      </div>

      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id} className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex items-start gap-3">
            <input
              type="checkbox"
              checked={item.status === 'done'}
              onChange={() => toggleStatus(item)}
              className="mt-1 accent-amber-400"
            />
            <div>
              <p className={`font-medium ${item.status === 'done' ? 'line-through text-slate-500' : ''}`}>
                {item.skill}
              </p>
              <p className="text-sm text-slate-400">{item.resource}</p>
              <span className="text-xs uppercase text-slate-500">{item.priority} priority</span>
            </div>
          </li>
        ))}
      </ul>

      <Link
        href={`/interview/setup?reportId=${reportId}`}
        className="inline-block bg-amber-400 text-slate-950 font-medium px-5 py-2.5 rounded-lg hover:bg-amber-300"
      >
        Practice interview questions on these gaps →
      </Link>
    </div>
  );
}
