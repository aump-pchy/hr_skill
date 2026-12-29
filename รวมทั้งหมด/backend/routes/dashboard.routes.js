import express from 'express';
import db from '../config/db.js';
import { ok, fail } from '../utils/response.js';
import { auth, allow } from '../middleware/auth.js';

const router = express.Router();
router.use(auth, allow('admin'));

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

router.get('/', async (req, res) => {
  try {
    const [userResult, committeeResult, topicResult, statusResult, scoreResult, progressResult, evaluateeStatusResult] = await Promise.all([
      db.query("SELECT COUNT(*) AS total FROM users WHERE role = 'evaluatee'"),
      db.query("SELECT COUNT(*) AS total FROM users WHERE role = 'committee'"),
      db.query('SELECT COUNT(*) AS total FROM topics'),
      db.query('SELECT status, COUNT(*) AS total FROM assignments GROUP BY status'),
      db.query(
        `SELECT a.id AS assignment_id, a.status, i.eval_type, i.weight, cs.score
         FROM assignments a
         JOIN indicators i ON i.topic_id = a.topic_id
         LEFT JOIN committee_scores cs
           ON cs.assignment_id = a.id AND cs.indicator_id = i.id
         WHERE a.status = 'confirmed'
         ORDER BY a.id, i.id`
      ),
      db.query(
        `SELECT u.id, u.full_name,
                COUNT(DISTINCT i.id) AS total_indicators,
                COUNT(DISTINCT ss.indicator_id) AS completed_indicators
         FROM users u
         LEFT JOIN topics t ON CURDATE() BETWEEN t.start_date AND t.end_date
         LEFT JOIN indicators i ON i.topic_id = t.id
         LEFT JOIN self_scores ss ON ss.indicator_id = i.id AND ss.evaluatee_id = u.id
         WHERE u.role = 'evaluatee'
         GROUP BY u.id, u.full_name
         ORDER BY u.full_name`
      ),
      db.query(
        `SELECT u.id, COUNT(a.id) AS assignment_count,
                SUM(CASE WHEN a.status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed_count
         FROM users u
         LEFT JOIN assignments a ON a.evaluatee_id = u.id
         WHERE u.role = 'evaluatee'
         GROUP BY u.id`
      )
    ]);

    const [userRows] = userResult;
    const [committeeRows] = committeeResult;
    const [topicRows] = topicResult;
    const [statusRows] = statusResult;
    const [scoreRows] = scoreResult;
    const [progressRows] = progressResult;
    const [evaluateeStatusRows] = evaluateeStatusResult;

    const statusCounts = { pending: 0, draft: 0, confirmed: 0 };
    for (const row of statusRows) {
      statusCounts[row.status] = Number(row.total);
    }

    const assignments = new Map();
    for (const row of scoreRows) {
      let assignment = assignments.get(row.assignment_id);
      if (!assignment) {
        assignment = { weightedTotal: 0, totalWeight: 0 };
        assignments.set(row.assignment_id, assignment);
      }

      const score = row.score === null ? null : weightedScore(row.eval_type, row.score, row.weight);
      if (score !== null) {
        assignment.weightedTotal += score;
        assignment.totalWeight += Number(row.weight);
      }
    }

    const completedScores = [...assignments.values()]
      .filter((assignment) => assignment.totalWeight > 0)
      .map((assignment) => (assignment.weightedTotal / assignment.totalWeight) * 100);
    const averageScore = completedScores.length
      ? round2(completedScores.reduce((total, score) => total + score, 0) / completedScores.length)
      : null;

    const assignmentTotal = statusRows.reduce((total, row) => total + Number(row.total), 0);
    const indicatorProgress = progressRows
      .map((row) => {
        const totalIndicators = Number(row.total_indicators);
        const completedIndicators = Number(row.completed_indicators);
        return {
          id: row.id,
          full_name: row.full_name,
          total_indicators: totalIndicators,
          completed_indicators: completedIndicators,
          percent: totalIndicators > 0
            ? Math.round((completedIndicators / totalIndicators) * 100)
            : 0
        };
      })
      .filter((row) => row.total_indicators > 0);
    const assignedEvaluatees = evaluateeStatusRows.filter((row) => Number(row.assignment_count) > 0);

    return ok(res, {
      personnel_count: Number(userRows[0].total),
      committee_count: Number(committeeRows[0].total),
      topic_count: Number(topicRows[0].total),
      assignment_count: assignmentTotal,
      completed_count: statusCounts.confirmed,
      incomplete_count: assignmentTotal - statusCounts.confirmed,
      status_counts: statusCounts,
      evaluatee_status: {
        self_assessment_count: indicatorProgress.filter(
          (row) => row.total_indicators > 0 && row.completed_indicators === row.total_indicators
        ).length,
        committee_completed_count: assignedEvaluatees.filter(
          (row) => Number(row.confirmed_count) === Number(row.assignment_count)
        ).length,
        committee_pending_count: assignedEvaluatees.filter(
          (row) => Number(row.confirmed_count) < Number(row.assignment_count)
        ).length
      },
      indicator_progress: indicatorProgress,
      score_summary: {
        average_percent: averageScore,
        evaluated_assignments: completedScores.length
      }
    });
  } catch (error) {
    console.error('Dashboard query failed:', error);
    return fail(res, 500, 'ไม่สามารถโหลดข้อมูล Dashboard ได้');
  }
});

export default router;
