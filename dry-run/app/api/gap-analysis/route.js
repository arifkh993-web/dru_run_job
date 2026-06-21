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
    if (!rateLimit(`gap:${ip}`, { max: 5, windowMs: 60_000 })) {
      return NextResponse.json(
        { error: 'Too many requests. Please wait a minute and try again.' },
        { status: 429 }
      );
    }

    const { jobTitle, resumeText, jobDescription } = await request.json();

    if (!resumeText || !jobDescription) {
      return NextResponse.json(
        { error: 'Resume text and job description are both required.' },
        { status: 400 }
      );
    }

    const userId = getOrCreateUserId();

    const prompt = `You are a career coach analyzing a candidate's fit for a role.

Job title: ${jobTitle || 'Not specified'}

Job description:
"""
${jobDescription}
"""

Candidate resume:
"""
${resumeText}
"""

Compare the resume against the job description. Respond with ONLY valid JSON, no preamble, no markdown fences, matching this exact shape:
{
  "matchScore": <integer 0-100>,
  "matchedSkills": [{"skill": "string", "evidence": "short string from resume"}],
  "partialSkills": [{"skill": "string", "reason": "short string explaining the gap"}],
  "missingSkills": [{"skill": "string", "priority": "high|medium|low", "resource": "a concrete, specific suggestion of how to learn or demonstrate this (course, project idea, or certification)"}],
  "summary": "2-3 sentence plain-language summary of overall fit"
}`;

    const report = await askClaudeForJSON(prompt, { maxTokens: 2500 });

    const id = randomUUID();
    const db = getDb();
    db.prepare(
      `INSERT INTO gap_reports (id, user_id, job_title, resume_text, jd_text, match_score, report_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, userId, jobTitle || '', resumeText, jobDescription, report.matchScore ?? 0, JSON.stringify(report));

    return NextResponse.json({ id, report });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: 'Failed to generate gap analysis. ' + err.message },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  const db = getDb();
  const row = db.prepare('SELECT * FROM gap_reports WHERE id = ?').get(id);
  if (!row) return NextResponse.json({ error: 'Report not found' }, { status: 404 });

  return NextResponse.json({
    id: row.id,
    jobTitle: row.job_title,
    matchScore: row.match_score,
    report: JSON.parse(row.report_json),
    createdAt: row.created_at,
  });
}
