// รายงานผลการประเมินรายบุคคล ของ admin (5.1.11–5.1.13)
import express from 'express';
import db from '../config/db.js';
import { ok, fail } from '../utils/response.js';
import { auth, allow } from '../middleware/auth.js';
import { totalPercent } from '../utils/score.js';

const router = express.Router();
router.use(auth, allow('admin'));

// รายการหัวข้อ สำหรับ dropdown
router.get('/topics', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT id, title FROM topics ORDER BY id DESC');
    return ok(res, rows);
  } catch (err) {
    return fail(res, 500, err.message);
  }
});

// รายชื่อผู้รับการประเมิน สำหรับ dropdown
router.get('/evaluatees', async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, full_name, position FROM users WHERE role = 'evaluatee' ORDER BY full_name"
    );
    return ok(res, rows);
  } catch (err) {
    return fail(res, 500, err.message);
  }
});

// รายงาน 1 คน ใน 1 หัวข้อ
router.get('/', async (req, res) => {
  const { topic_id, evaluatee_id } = req.query;
  if (!topic_id || !evaluatee_id) return fail(res, 400, 'กรุณาเลือกหัวข้อและผู้รับการประเมิน');

  try {
    // 1) หัวข้อ + ผู้รับการประเมิน
    const [[topic]] = await db.query('SELECT * FROM topics WHERE id = ?', [topic_id]);
    const [[evaluatee]] = await db.query(
      "SELECT id, full_name, position FROM users WHERE id = ? AND role = 'evaluatee'",
      [evaluatee_id]
    );
    if (!topic || !evaluatee) return fail(res, 404, 'ไม่พบข้อมูล');

    // 2) ตัวชี้วัด + คะแนนประเมินตนเอง
    const [indicators] = await db.query(
      `SELECT i.*, ss.score AS self_score
       FROM indicators i
       LEFT JOIN self_scores ss ON ss.indicator_id = i.id AND ss.evaluatee_id = ?
       WHERE i.topic_id = ?
       ORDER BY i.id`,
      [evaluatee_id, topic_id]
    );

    // 3) กรรมการแต่ละคน + คะแนนที่ให้
    const [assignments] = await db.query(
      'SELECT id, committee_role, status FROM assignments WHERE topic_id = ? AND evaluatee_id = ?',
      [topic_id, evaluatee_id]
    );
    const percents = [];
    for (const a of assignments) {
      const [scores] = await db.query(
        `SELECT i.id AS indicator_id, i.eval_type, i.weight, cs.score
         FROM indicators i
         LEFT JOIN committee_scores cs ON cs.indicator_id = i.id AND cs.assignment_id = ?
         WHERE i.topic_id = ?`,
        [a.id, topic_id]
      );
      a.indicators = scores;
      if (a.status === 'confirmed') percents.push(totalPercent(scores));
    }

    // 4) สถานะรวม + คะแนนรวม (เฉลี่ยจากกรรมการที่ยืนยันแล้ว)
    let status = 'unassigned';
    if (assignments.length) {
      if (percents.length === assignments.length) status = 'confirmed';
      else if (assignments.some((a) => a.status !== 'pending')) status = 'in_progress';
      else status = 'pending';
    }
    const total_percent = percents.length
      ? Math.round((percents.reduce((sum, p) => sum + p, 0) / percents.length) * 100) / 100
      : null;

    return ok(res, { topic, evaluatee, status, indicators, assignments, total_percent });
  } catch (err) {
    return fail(res, 500, err.message);
  }
});

export default router;
