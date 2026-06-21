import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getDb } from '../../../lib/db';
import { askClaudeForJSON } from '../../../lib/anthropic';
import { rateLimit, getClientIp } from '../../../lib/rateLimit';

export const runtime = 'nodejs';

function countFillerWords(text) {
  const fillers = ['um', 'uh', 'like', 'you know', 'basically', 'actually', 'sort of', 'kind of'];
  const lower = (text || '').toLowerCase();
  let count = 0;
  for (const filler of fillers) {
    const matches = lower.match(new RegExp(`\\b${filler}\\b`, 'g'));
    if (matches) count += matches.length;
  }
  return count;
}

export async function POST(request) {
  try {
    const ip = getClientIp(request);
    if (!rateLimit(`interview-fb:${ip}`, { max: 20, windowMs: 60_000 })) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a minute and try again.' },
        { status: 429 }
      );
    }

    const { sessionId, questionIndex, question, transcript, idealAnswerPoints } = await request.json();

    const fillerWordCount = countFillerWords(transcript);
    const wordCount = (transcript || '').trim().split(/\s+/).filter(Boolean).length;

    const prompt = `You are an interview coach. The candidate was asked:
"${question}"

A strong answer would cover: ${(idealAnswerPoints || []).join('; ') || 'general relevance and clarity'}

The candidate's spoken answer (transcribed) was:
"""
${transcript}
"""

Respond with ONLY valid JSON, no markdown fences:
{
  "score": <integer 0-100>,
  "strengths": ["short bullet", "short bullet"],
  "improvements": ["short bullet", "short bullet"],
  "structureNote": "one sentence on whether they used a clear structure (e.g. STAR for behavioral questions) or rambled",
  "missedPoints": ["any key point from the ideal answer they did not mention"]
}`;

    const feedback = await askClaudeForJSON(prompt, { maxTokens: 1200 });
    feedback.fillerWordCount = fillerWordCount;
    feedback.wordCount = wordCount;

    const db = getDb();
    db.prepare(
      `INSERT INTO interview_answers (id, session_id, question_index, question, transcript, feedback_json, score)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(randomUUID(), sessionId, questionIndex, question, transcript, JSON.stringify(feedback), feedback.score ?? 0);

    return NextResponse.json({ feedback });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: 'Failed to generate feedback. ' + err.message },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get('sessionId');
  if (!sessionId) return NextResponse.json({ error: 'Missing sessionId' }, { status: 400 });

  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM interview_answers WHERE session_id = ? ORDER BY question_index')
    .all(sessionId);

  return NextResponse.json({
    answers: rows.map((r) => ({ ...r, feedback: JSON.parse(r.feedback_json) })),
  });
}
