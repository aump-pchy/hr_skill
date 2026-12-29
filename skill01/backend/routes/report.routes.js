import express from 'express';
import db from '../config/db.js';
import { ok, fail } from '../utils/response.js';
import { auth, allow } from '../middleware/auth.js';

const router = express.Router();
router.use(auth, allow('admin'));

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

function weightedScore(evalType, score, weight) {
  const numericScore = Number(score);
  const numericWeight = Number(weight);
  if (!Number.isFinite(numericScore) || !Number.isFinite(numericWeight)) return null;

  if (evalType === 'yes_no') return numericScore * numericWeight;
  if (evalType === 'scale_4') return (numericScore / 4) * numericWeight;
  return null;
}

router.get('/topics', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, title FROM topics ORDER BY id DESC');
    return ok(res, rows);
  } catch (error) {
    console.error('Report topics query failed:', error);
    return fail(res, 500, 'ไม่สามารถโหลดหัวข้อการประเมินได้');
  }
});

router.get('/evaluatees', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, full_name, position
       FROM users
       WHERE role = 'evaluatee'
       ORDER BY full_name, id`
    );
    return ok(res, rows);
  } catch (error) {
    console.error('Report evaluatees query failed:', error);
    return fail(res, 500, 'ไม่สามารถโหลดรายชื่อบุคลากรได้');
  }
});

router.get('/', async (req, res) => {
  const topicId = parseId(req.query.topic_id);
  const evaluateeId = parseId(req.query.evaluatee_id);
  if (!topicId || !evaluateeId) {
    return fail(res, 400, 'กรุณาระบุ topic_id และ evaluatee_id ที่ถูกต้อง');
  }

  try {
    const [topicRows] = await db.query(
      'SELECT id, title, description, start_date, end_date FROM topics WHERE id = ?',
      [topicId]
    );
    if (!topicRows.length) return fail(res, 404, 'ไม่พบหัวข้อการประเมิน');

    const [evaluateeRows] = await db.query(
      `SELECT id, full_name, email, phone, position
       FROM users
       WHERE id = ? AND role = 'evaluatee'`,
      [evaluateeId]
    );
    if (!evaluateeRows.length) return fail(res, 404, 'ไม่พบผู้รับการประเมิน');

    const [indicatorRows] = await db.query(
      `SELECT i.id, i.name, i.detail, i.weight, i.eval_type, i.evidence_note,
              ss.score AS self_score,
              e.id AS evidence_id, e.detail AS evidence_detail,
              e.file_path, e.url
       FROM indicators i
       LEFT JOIN self_scores ss
         ON ss.indicator_id = i.id AND ss.evaluatee_id = ?
       LEFT JOIN evidences e
         ON e.indicator_id = i.id AND e.evaluatee_id = ?
       WHERE i.topic_id = ?
       ORDER BY i.id, e.id`,
      [evaluateeId, evaluateeId, topicId]
    );

    const indicatorsById = new Map();
    for (const row of indicatorRows) {
      let indicator = indicatorsById.get(row.id);
      if (!indicator) {
        indicator = {
          id: row.id,
          name: row.name,
          detail: row.detail,
          weight: Number(row.weight),
          eval_type: row.eval_type,
          evidence_note: row.evidence_note,
          self_score: row.self_score,
          evidences: []
        };
        indicatorsById.set(row.id, indicator);
      }

      if (row.evidence_id !== null) {
        indicator.evidences.push({
          id: row.evidence_id,
          detail: row.evidence_detail,
          file_path: row.file_path,
          url: row.url
        });
      }
    }

    const [assignmentRows] = await db.query(
      `SELECT a.id AS assignment_id, a.committee_role, a.status,
              a.overall_comment, a.confirmed_at,
              c.id AS committee_id, c.full_name AS committee_name,
              c.position AS committee_position,
              i.id AS indicator_id, i.name AS indicator_name,
              i.eval_type, i.weight, cs.score
       FROM assignments a
       JOIN users c ON c.id = a.committee_id
       LEFT JOIN indicators i ON i.topic_id = a.topic_id
       LEFT JOIN committee_scores cs
         ON cs.assignment_id = a.id AND cs.indicator_id = i.id
       WHERE a.topic_id = ? AND a.evaluatee_id = ?
       ORDER BY a.id, i.id`,
      [topicId, evaluateeId]
    );

    const assignmentsById = new Map();
    for (const row of assignmentRows) {
      let assignment = assignmentsById.get(row.assignment_id);
      if (!assignment) {
        assignment = {
          id: row.assignment_id,
          committee_role: row.committee_role,
          status: row.status,
          overall_comment: row.overall_comment,
          confirmed_at: row.confirmed_at,
          committee: {
            id: row.committee_id,
            full_name: row.committee_name,
            position: row.committee_position
          },
          indicators: [],
          total_weighted_score: 0,
          total_weight: 0,
          total_percent: null
        };
        assignmentsById.set(row.assignment_id, assignment);
      }

      if (row.indicator_id === null) continue;

      const indicatorScore = row.score === null
        ? null
        : weightedScore(row.eval_type, row.score, row.weight);
      assignment.indicators.push({
        indicator_id: row.indicator_id,
        name: row.indicator_name,
        eval_type: row.eval_type,
        weight: Number(row.weight),
        score: row.score,
        weighted_score: indicatorScore === null ? null : round2(indicatorScore)
      });

      if (indicatorScore !== null) {
        assignment.total_weighted_score += indicatorScore;
        assignment.total_weight += Number(row.weight);
      }
    }

    const assignments = [...assignmentsById.values()];
    const confirmedPercentages = [];
    for (const assignment of assignments) {
      assignment.total_weighted_score = round2(assignment.total_weighted_score);
      if (assignment.total_weight > 0) {
        assignment.total_percent = round2(
          (assignment.total_weighted_score / assignment.total_weight) * 100
        );
        if (assignment.status === 'confirmed') {
          confirmedPercentages.push(assignment.total_percent);
        }
      }
    }

    const confirmedCount = assignments.filter((item) => item.status === 'confirmed').length;
    const status = assignments.length === 0
      ? 'unassigned'
      : confirmedCount === assignments.length
        ? 'confirmed'
        : confirmedCount > 0 || assignments.some((item) => item.status === 'draft')
          ? 'in_progress'
          : 'pending';

    return ok(res, {
      topic: topicRows[0],
      evaluatee: evaluateeRows[0],
      status,
      indicators: [...indicatorsById.values()],
      assignments,
      total_percent: confirmedPercentages.length
        ? round2(
            confirmedPercentages.reduce((total, value) => total + value, 0) /
              confirmedPercentages.length
          )
        : null
    });
  } catch (error) {
    console.error('Evaluation report query failed:', error);
    return fail(res, 500, 'ไม่สามารถโหลดรายงานผลการประเมินได้');
  }
});

export default router;
