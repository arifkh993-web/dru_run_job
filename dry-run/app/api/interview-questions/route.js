import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getDb } from '../../../lib/db';
import { askClaudeForJSON } from '../../../lib/anthropic';
import { getOrCreateUserId } from '../../../lib/userId';
import { rateLimit, getClientIp } from '../../../lib/rateLimit';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    if (!rateLimit(`interview-q:${ip}`, { max: 8, windowMs: 60_000 })) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a minute and try again.' },
        { status: 429 }
      );
    }

    const { reportId, role, interviewType, difficulty } = await request.json();
    const userId = getOrCreateUserId();
    const db = getDb();

    let weakSkills = [];
    if (reportId) {
      const reportRow = db.prepare('SELECT report_json FROM gap_reports WHERE id = ?').get(reportId);
      if (reportRow) {
        const report = JSON.parse(reportRow.report_json);
        weakSkills = [
          ...(report.missingSkills || []).map((s) => s.skill),
          ...(report.partialSkills || []).map((s) => s.skill),
        ];
      }
    }

    const prompt = `Generate 6 mock interview questions for a "${role}" role.
Interview type: ${interviewType} (behavioral, technical, or mixed)
Difficulty: ${difficulty}
${weakSkills.length ? `Weight at least half the questions toward these specific skill gaps the candidate needs to demonstrate: ${weakSkills.join(', ')}.` : ''}

Respond with ONLY valid JSON, no markdown fences:
{
  "questions": [
    {"question": "string", "type": "behavioral|technical", "targetsSkill": "string or null", "idealAnswerPoints": ["short bullet", "short bullet", "short bullet"]}
  ]
}`;

    const result = await askClaudeForJSON(prompt, { maxTokens: 2000 });
    const sessionId = randomUUID();

    db.prepare(
      `INSERT INTO interview_sessions (id, user_id, report_id, role, interview_type, difficulty, questions_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      sessionId,
      userId,
      reportId || null,
      role,
      interviewType,
      difficulty,
      JSON.stringify(result.questions)
    );

    return NextResponse.json({ sessionId, questions: result.questions });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: 'Failed to generate interview questions. ' + err.message },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get('sessionId');
  if (!sessionId) return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 });

  const db = getDb();
  const row = db.prepare('SELECT * FROM interview_sessions WHERE id = ?').get(sessionId);
  if (!row) return NextResponse.json({ error: 'Session not found' }, { status: 404 });

  return NextResponse.json({ ...row, questions: JSON.parse(row.questions_json) });
}
