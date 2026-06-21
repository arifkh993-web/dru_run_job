import { NextResponse } from 'next/server';
import { getDb } from '../../../lib/db';
import { getOrCreateUserId } from '../../../lib/userId';

export const runtime = 'nodejs';

export async function GET() {
  const userId = getOrCreateUserId();
  const db = getDb();

  const reports = db
    .prepare(
      'SELECT id, job_title, match_score, created_at FROM gap_reports WHERE user_id = ? ORDER BY created_at DESC'
    )
    .all(userId);

  const planStats = reports.map((r) => {
    const items = db.prepare('SELECT status FROM learning_plan_items WHERE report_id = ?').all(r.id);
    const total = items.length;
    const done = items.filter((i) => i.status === 'done').length;
    return { reportId: r.id, total, done };
  });

  const sessions = db
    .prepare(
      'SELECT id, role, created_at FROM interview_sessions WHERE user_id = ? ORDER BY created_at ASC'
    )
    .all(userId);

  const sessionScores = sessions
    .map((s) => {
      const answers = db.prepare('SELECT score FROM interview_answers WHERE session_id = ?').all(s.id);
      const avg = answers.length
        ? Math.round(answers.reduce((a, b) => a + b.score, 0) / answers.length)
        : null;
      return { sessionId: s.id, role: s.role, date: s.created_at, avgScore: avg, answeredCount: answers.length };
    })
    .filter((s) => s.avgScore !== null);

  const latestMatch = reports[0]?.match_score ?? null;
  const latestInterview = sessionScores[sessionScores.length - 1]?.avgScore ?? null;
  const readinessScore =
    latestMatch !== null && latestInterview !== null
      ? Math.round((latestMatch + latestInterview) / 2)
      : latestMatch ?? latestInterview ?? null;

  return NextResponse.json({ reports, planStats, sessionScores, readinessScore });
}
