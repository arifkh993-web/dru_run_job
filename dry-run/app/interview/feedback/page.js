'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

export default function InterviewFeedbackPage() {
  const params = useSearchParams();
  const sessionId = params.get('sessionId');
  const [answers, setAnswers] = useState([]);

  useEffect(() => {
    if (!sessionId) return;
    fetch(`/api/interview-feedback?sessionId=${sessionId}`)
      .then((res) => res.json())
      .then((d) => setAnswers(d.answers || []));
  }, [sessionId]);

  const avg = answers.length
    ? Math.round(answers.reduce((a, b) => a + b.score, 0) / answers.length)
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Session summary</h1>
        <p className="text-slate-400">
          Average score: <span className="text-amber-300 font-semibold">{avg}/100</span> across{' '}
          {answers.length} questions
        </p>
      </div>

      <ul className="space-y-4">
        {answers.map((a) => (
          <li key={a.id} className="bg-slate-900 border border-slate-800 rounded-lg p-4 space-y-2">
            <p className="font-medium">{a.question}</p>
            <p className="text-sm text-slate-400 italic">"{a.transcript}"</p>
            <p className="text-sm text-amber-300">Score: {a.feedback.score}/100</p>
          </li>
        ))}
      </ul>

      <Link
        href="/dashboard"
        className="inline-block bg-amber-400 text-slate-950 font-medium px-5 py-2.5 rounded-lg hover:bg-amber-300"
      >
        View my progress dashboard →
      </Link>
    </div>
  );
}
