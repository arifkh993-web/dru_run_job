'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';

export default function InterviewSetupPage() {
  const params = useSearchParams();
  const router = useRouter();
  const reportId = params.get('reportId');

  const [role, setRole] = useState('');
  const [interviewType, setInterviewType] = useState('mixed');
  const [difficulty, setDifficulty] = useState('medium');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!reportId) return;
    fetch(`/api/gap-analysis?id=${reportId}`)
      .then((res) => res.json())
      .then((d) => setRole(d.jobTitle || ''));
  }, [reportId]);

  async function handleStart(event) {
    event.preventDefault();
    setError('');

    if (!role.trim()) {
      setError('Enter the role you are practicing for.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/interview-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId, role, interviewType, difficulty }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push(`/interview/practice?sessionId=${data.sessionId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleStart} className="space-y-5 max-w-lg">
      <h1 className="text-2xl font-semibold">Set up your mock interview</h1>

      <div>
        <label className="block text-sm text-slate-400 mb-1">Role</label>
        <input
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2"
        />
      </div>

      <div>
        <label className="block text-sm text-slate-400 mb-1">Interview type</label>
        <select
          value={interviewType}
          onChange={(e) => setInterviewType(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2"
        >
          <option value="behavioral">Behavioral</option>
          <option value="technical">Technical</option>
          <option value="mixed">Mixed</option>
        </select>
      </div>

      <div>
        <label className="block text-sm text-slate-400 mb-1">Difficulty</label>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2"
        >
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>

      <p className="text-xs text-slate-500">
        Questions will lean toward the skill gaps from your last report, where relevant.
      </p>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      <button
        disabled={loading}
        className="bg-amber-400 text-slate-950 font-medium px-5 py-2.5 rounded-lg hover:bg-amber-300 disabled:opacity-50"
      >
        {loading ? 'Preparing questions…' : 'Start mock interview →'}
      </button>
    </form>
  );
}
