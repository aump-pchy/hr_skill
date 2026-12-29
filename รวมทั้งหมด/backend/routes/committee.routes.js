import express from 'express';
import db from '../config/db.js';
import { ok, fail } from '../utils/response.js';
import { totalPercent, weightedScore } from '../utils/score.js';
import { isValidScore } from '../utils/validate.js';
import { auth, allow } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();
router.use(auth, allow('committee'));

router.get('/assignments', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT a.id, a.status, a.committee_role, u.full_name AS evaluatee_name, u.position, t.title AS topic_title
       FROM assignments a
       JOIN users u ON u.id = a.evaluatee_id
       JOIN topics t ON t.id = a.topic_id
       WHERE a.committee_id = ?
       ORDER BY a.id`,
      [req.user.id]
    );
    ok(res, rows);
  } catch (e) {
    fail(res, 500, e.message);
  }
});

async function myAssignment(id, userId) {
  const [rows] = await db.query(
    `SELECT a.*, u.full_name AS evaluatee_name, u.position, t.title AS topic_title
     FROM assignments a
     JOIN users u ON u.id = a.evaluatee_id
     JOIN topics t ON t.id = a.topic_id
     WHERE a.id = ? AND a.committee_id = ?`,
    [id, userId]
  );
  return rows[0] || null;
}

router.get('/assignments/:id', async (req, res) => {
  try {
    const assignment = await myAssignment(req.params.id, req.user.id);
    if (!assignment) return fail(res, 404, 'ไม่พบรายการประเมิน');

    const [indicators] = await db.query(
      `SELECT i.id, i.name, i.detail, i.weight, i.eval_type, i.evidence_note,
              ss.score AS self_score,
              cs.score AS my_score
       FROM indicators i
       LEFT JOIN self_scores ss ON ss.indicator_id = i.id AND ss.evaluatee_id = ?
       LEFT JOIN committee_scores cs ON cs.indicator_id = i.id AND cs.assignment_id = ?
       WHERE i.topic_id = ?
       ORDER BY i.id`,
      [assignment.evaluatee_id, assignment.id, assignment.topic_id]
    );

    const [evidences] = await db.query(
      'SELECT id, indicator_id, detail, file_path, url FROM evidences WHERE evaluatee_id = ?',
      [assignment.evaluatee_id]
    );

    const items = indicators.map((ind) => ({
      ...ind,
      weighted_score:
        ind.my_score !== null && ind.my_score !== undefined
          ? Math.round(weightedScore(ind.eval_type, ind.my_score, ind.weight) * 100) / 100
          : null,
      evidences: evidences.filter((ev) => ev.indicator_id === ind.id)
    }));

    const total_percent = totalPercent(
      items.map((it) => ({
        eval_type: it.eval_type,
        score: it.my_score,
        weight: it.weight
      }))
    );

    return ok(res, {
      assignment,
      indicators: items,
      total_percent
    });
  } catch (e) {
    return fail(res, 500, e.message);
  }
});

router.put('/assignments/:id/scores', upload.single('signature'), async (req, res) => {
  try {
    const assignment = await myAssignment(req.params.id, req.user.id);
    if (!assignment) return fail(res, 404, 'ไม่พบรายการประเมิน');
    if (assignment.status === 'confirmed') {
      return fail(res, 403, 'ยืนยันผลประเมินแล้ว ไม่สามารถแก้ไขได้');
    }

    // แปลง scores กรณีส่งมาแบบ FormData (จะเป็น JSON string)
    const rawScores = typeof req.body.scores === 'string' ? JSON.parse(req.body.scores) : (req.body.scores || []);
    const overall_comment = req.body.overall_comment || '';

    const [indicators] = await db.query(
      'SELECT id, name, eval_type FROM indicators WHERE topic_id = ?',
      [assignment.topic_id]
    );
    const indMap = new Map(indicators.map((i) => [i.id, i]));

    for (const item of rawScores) {
      if (item.score === null || item.score === undefined || item.score === '') continue;
      const ind = indMap.get(Number(item.indicator_id));
      if (!ind) return fail(res, 400, `ไม่พบตัวชี้วัดรหัส ${item.indicator_id}`);
      if (!isValidScore(item.score, ind.eval_type)) {
        return fail(res, 400, `คะแนนของตัวชี้วัด "${ind.name}" ไม่ถูกต้อง`);
      }
    }

    for (const item of rawScores) {
      if (item.score === null || item.score === undefined || item.score === '') {
        await db.query(
          'DELETE FROM committee_scores WHERE assignment_id = ? AND indicator_id = ?',
          [assignment.id, item.indicator_id]
        );
      } else {
        await db.query(
          `INSERT INTO committee_scores (assignment_id, indicator_id, score)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE score = VALUES(score)`,
          [assignment.id, item.indicator_id, Number(item.score)]
        );
      }
    }

    const signature_path = req.file?.filename || assignment.signature_path || null;
    await db.query(
      `UPDATE assignments SET overall_comment = ?, signature_path = ?, status = 'draft' WHERE id = ?`,
      [overall_comment, signature_path, assignment.id]
    );

    return ok(res, { signature_path }, 'บันทึกร่างสำเร็จ');
  } catch (e) {
    return fail(res, 500, e.message);
  }
});

router.put('/assignments/:id/confirm', upload.single('signature'), async (req, res) => {
  try {
    const assignment = await myAssignment(req.params.id, req.user.id);
    if (!assignment) return fail(res, 404, 'ไม่พบรายการประเมิน');
    if (assignment.status === 'confirmed') {
      return fail(res, 400, 'รายการนี้ยืนยันผลประเมินไปแล้ว');
    }

    // ใช้ไฟล์ใหม่ที่เพิ่งส่งมา หรือใช้ไฟล์เดิมที่เคยบันทึกร่างไว้
    const signature_path = req.file ? req.file.filename : assignment.signature_path;
    if (!signature_path) {
      return fail(res, 400, 'กรุณาลงลายมือชื่อก่อนยืนยันการประเมิน');
    }

    const [[{ total_ind }]] = await db.query(
      'SELECT COUNT(*) AS total_ind FROM indicators WHERE topic_id = ?',
      [assignment.topic_id]
    );

    const [[{ scored_ind }]] = await db.query(
      'SELECT COUNT(*) AS scored_ind FROM committee_scores WHERE assignment_id = ? AND score IS NOT NULL',
      [assignment.id]
    );

    if (scored_ind < total_ind) {
      return fail(res, 400, `กรุณาให้คะแนนให้ครบทุกตัวชี้วัด (ให้แล้ว ${scored_ind}/${total_ind} ข้อ)`);
    }

    await db.query(
      `UPDATE assignments SET status = 'confirmed', signature_path = ?, confirmed_at = NOW() WHERE id = ?`,
      [signature_path, assignment.id]
    );

    return ok(res, null, 'ยืนยันผลประเมินและลงนามสำเร็จ');
  } catch (e) {
    return fail(res, 500, e.message);
  }
});

export default router;