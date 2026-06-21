import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { getDb } from '../../../lib/db';

export const runtime = 'nodejs';

// Reuses the missing/partial skills already identified in the gap report —
// no extra Claude call needed here, which keeps this step instant and free.
export async function POST(request) {
  const { reportId } = await request.json();
  const db = getDb();

  const reportRow = db.prepare('SELECT * FROM gap_reports WHERE id = ?').get(reportId);
  if (!reportRow) return NextResponse.json({ error: 'Report not found' }, { status: 404 });

  const existing = db
    .prepare('SELECT id FROM learning_plan_items WHERE report_id = ?')
    .get(reportId);

  if (existing) {
    const items = db
      .prepare('SELECT * FROM learning_plan_items WHERE report_id = ? ORDER BY priority')
      .all(reportId);
    return NextResponse.json({ items });
  }

  const report = JSON.parse(reportRow.report_json);
  const insert = db.prepare(
    `INSERT INTO learning_plan_items (id, report_id, skill, priority, resource) VALUES (?, ?, ?, ?, ?)`
  );

  const allGaps = [
    ...(report.missingSkills || []).map((s) => ({
      skill: s.skill,
      priority: s.priority || 'medium',
      resource: s.resource || '',
    })),
    ...(report.partialSkills || []).map((s) => ({
      skill: s.skill,
      priority: 'low',
      resource: s.reason || '',
    })),
  ];

  const priorityOrder = { high: 0, medium: 1, low: 2 };
  allGaps.sort((a, b) => (priorityOrder[a.priority] ?? 1) - (priorityOrder[b.priority] ?? 1));

  for (const gap of allGaps) {
    insert.run(randomUUID(), reportId, gap.skill, gap.priority, gap.resource);
  }

  const items = db.prepare('SELECT * FROM learning_plan_items WHERE report_id = ?').all(reportId);
  return NextResponse.json({ items });
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const reportId = searchParams.get('reportId');
  if (!reportId) return NextResponse.json({ error: 'Missing reportId' }, { status: 400 });

  const db = getDb();
  const items = db.prepare('SELECT * FROM learning_plan_items WHERE report_id = ?').all(reportId);
  return NextResponse.json({ items });
}

export async function PATCH(request) {
  const { itemId, status } = await request.json();
  const db = getDb();
  db.prepare('UPDATE learning_plan_items SET status = ? WHERE id = ?').run(status, itemId);
  return NextResponse.json({ ok: true });
}
