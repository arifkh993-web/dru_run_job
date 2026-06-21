'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const router = useRouter();
  const [jobTitle, setJobTitle] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!resumeText.trim() || !jobDescription.trim()) {
      setError('Paste your resume text and the job description to continue.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/gap-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobTitle, resumeText, jobDescription }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong.');
      router.push(`/results?id=${data.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <section className="mb-12">
        <h1 className="text-4xl font-semibold tracking-tight mb-3">
          Find what's missing. Practice until it isn't.
        </h1>
        <p className="text-slate-400 text-lg max-w-2xl">
          Paste your resume and a job description. We'll show you exactly what's missing,
          build you a learning plan, then run you through mock interviews that target your
          weak spots — out loud, not just text.
        </p>
      </section>

      <form onSubmit={handleSubmit} className="space-y-5 bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div>
          <label className="block text-sm text-slate-400 mb-1">Target job title (optional)</label>
          <input
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="e.g. Senior Product Manager"
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 outline-none focus:border-slate-600"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-1">Your resume (paste as text)</label>
          <textarea
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            rows={8}
            placeholder="Paste your resume content here..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 outline-none focus:border-slate-600"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-1">Job description</label>
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            rows={8}
            placeholder="Paste the job description here..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 outline-none focus:border-slate-600"
          />
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="bg-amber-400 text-slate-950 font-medium px-5 py-2.5 rounded-lg hover:bg-amber-300 disabled:opacity-50"
        >
          {loading ? 'Analyzing…' : 'See my skill gap'}
        </button>
      </form>
    </div>
  );
}
