import express from 'express';
import db from '../config/db.js';
import { ok, fail } from '../utils/response.js';
import { required, isValidScore } from '../utils/validate.js';
import upload from '../middleware/upload.js';
import { auth, allow } from '../middleware/auth.js';

const router = express.Router();
router.use(auth, allow('evaluatee'));

async function openTopics(){
    const [rows] = await db.query(
        'SELECT * FROM topics WHERE CURDATE() BETWEEN start_date AND end_date ORDER BY id DESC'
    );
    return rows;
}

router.put('/profile', async(req, res) => {
    try{
        const err = required(req.body, ['full_name', 'email']);
    if (err) return fail(res, 400, err);
    const { full_name, email, phone, position } = req.body;
    await db.query('UPDATE users SET full_name = ?, email = ?, phone = ?, position = ? WHERE id = ?', [
      full_name,
      email,
      phone || null,
      position || null,
      req.user.id,
    ]);
    ok(res, null, 'บันทึกข้อมูลส่วนตัวสำเร็จ');
  } catch (e) {
    fail(res, 500, e.message);
  }
});

router.get('/indicators', async (req, res) => {
  try {
    const topics = await openTopics();
    if (!topics.length) return fail(res, 404, 'ยังไม่เปิดการประเมิน');

    const topic = req.query.topic_id === undefined
      ? topics[0]
      : topics.find((item) => String(item.id) === String(req.query.topic_id));
    if (!topic) return fail(res, 404, 'ไม่พบหัวข้อที่เปิดให้ประเมิน');

    const [indicators] = await db.query(
      `SELECT i.id, i.topic_id, t.title AS topic_title, i.name, i.detail, i.weight, i.eval_type, i.evidence_note,
              ss.score AS self_score
       FROM indicators i
       JOIN topics t ON t.id = i.topic_id
       LEFT JOIN self_scores ss ON ss.indicator_id = i.id AND ss.evaluatee_id = ?
       WHERE i.topic_id = ?
       ORDER BY i.id`,
      [req.user.id, topic.id]
    );

    const [evidences] = await db.query(
      'SELECT id, indicator_id, detail, file_path, url FROM evidences WHERE evaluatee_id = ? ORDER BY id',
      [req.user.id]
    );

    const items = indicators.map((ind) => ({
      ...ind,
      evidences: evidences.filter((ev) => ev.indicator_id === ind.id),
    }));

    return ok(res, { topic, topics, indicators: items });
  } catch (e) {
    return fail(res, 500, e.message);
  }
});

router.put('/self-scores/:indicatorId', async (req, res) => {
  try {
    const { indicatorId } = req.params;
    const { score } = req.body;

    const [indRows] = await db.query('SELECT id, eval_type FROM indicators WHERE id = ?', [indicatorId]);
    const indicator = indRows[0];
    if (!indicator) return fail(res, 404, 'ไม่พบตัวชี้วัด');

    if (score === null || score === undefined || score === '') {
      return fail(res, 400, 'กรุณาระบุคะแนน');
    }
    if (!isValidScore(score, indicator.eval_type)) {
      return fail(res, 400, 'คะแนนไม่อยู่ในช่วงที่กำหนด');
    }

    await db.query(
      `INSERT INTO self_scores (evaluatee_id, indicator_id, score)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE score = VALUES(score)`,
      [req.user.id, indicatorId, Number(score)]
    );

    return ok(res, null, 'บันทึกคะแนนประเมินตนเองสำเร็จ');
  } catch (e) {
    return fail(res, 500, e.message);
  }
});

router.post('/evidences', upload.single('file'), async (req, res) => {
  try {
    const err = required(req.body, ['indicator_id', 'detail']);
    if (err) return fail(res, 400, err);

    const { indicator_id, detail, url } = req.body;
    const [indRows] = await db.query('SELECT id FROM indicators WHERE id = ?', [indicator_id]);
    if (!indRows[0]) return fail(res, 404, 'ไม่พบตัวชี้วัด');

    const file_path = req.file ? req.file.filename : '';
    const evidenceUrl = typeof url === 'string' ? url.trim() : '';

    const [result] = await db.query(
      'INSERT INTO evidences (evaluatee_id, indicator_id, detail, file_path, url) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, indicator_id, detail.trim(), file_path, evidenceUrl]
    );

    return ok(
      res,
      { id: result.insertId, indicator_id: Number(indicator_id), detail: detail.trim(), file_path, url: evidenceUrl },
      'เพิ่มหลักฐานสำเร็จ',
      201
    );
  } catch (e) {
    return fail(res, 500, e.message);
  }
});

router.delete('/evidences/:id', async (req, res) => {
  try {
    const [result] = await db.query(
      'DELETE FROM evidences WHERE id = ? AND evaluatee_id = ?',
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) return fail(res, 404, 'ไม่พบหลักฐานหรือไม่มีสิทธิ์ลบ');

    return ok(res, null, 'ลบหลักฐานสำเร็จ');
  } catch (e) {
    return fail(res, 500, e.message);
  }
});

router.get('/comments', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT a.id, a.topic_id, a.committee_role, a.overall_comment, a.status, a.confirmed_at,
              u.full_name AS committee_name, u.position AS committee_position,
              t.title AS topic_title
       FROM assignments a
       JOIN users u ON u.id = a.committee_id
       JOIN topics t ON t.id = a.topic_id
       WHERE a.evaluatee_id = ?
       ORDER BY a.id`,
      [req.user.id]
    );

    return ok(res, rows);
  } catch (e) {
    return fail(res, 500, e.message);
  }
});

export default router;