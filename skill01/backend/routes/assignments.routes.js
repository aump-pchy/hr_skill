import express from 'express';
import db from '../config/db.js';
import { ok, fail } from '../utils/response.js';
import { required } from '../utils/validate.js';
import { auth, allow } from '../middleware/auth.js';

const router = express.Router();

router.use(auth, allow('admin'));

const committeeRoles = ['chair', 'member'];

function isValidCommitteeRole(role) {
  return committeeRoles.includes(role);
}

async function openTopic(topicId) {
  const [rows] = topicId === undefined
    ? await db.query(
      `SELECT id FROM topics
       WHERE CURDATE() BETWEEN start_date AND end_date
       ORDER BY id DESC
       LIMIT 1`
    )
    : await db.query(
      `SELECT id FROM topics
       WHERE id = ? AND CURDATE() BETWEEN start_date AND end_date`,
      [topicId]
    );
  return rows[0] || null;
}

router.get('/', async (req, res) => {
  try {
    const topic = await openTopic(req.query.topic_id);
    if (!topic) return fail(res, 404, 'ไม่มีหัวข้อที่เปิดให้มอบหมาย');

    const [rows] = await db.query(
      `SELECT a.*, e.full_name AS evaluatee_name, c.full_name AS committee_name
       FROM assignments a
       JOIN users e ON e.id = a.evaluatee_id
       JOIN users c ON c.id = a.committee_id
       WHERE a.topic_id = ?
       ORDER BY e.full_name, a.committee_role`,
      [topic.id]
    );
    ok(res, rows);
  } catch (err) {
    fail(res, 500, err.message);
  }
});

router.post('/', async (req, res) => {
  try {
    const { topic_id, evaluatee_id, committee_id, committee_role } = req.body;

    const err = required(req.body, ['evaluatee_id', 'committee_id', 'committee_role']);
    if (err) return fail(res, 400, err);
    if (!isValidCommitteeRole(committee_role)) {
      return fail(res, 400, "committee_role ต้องเป็น 'chair' หรือ 'member'");
    }

    const topic = await openTopic(topic_id);
    if (!topic) return fail(res, 400, 'ไม่มีหัวข้อที่เปิดให้มอบหมาย');

    const [users] = await db.query(
      'SELECT id, role FROM users WHERE id IN (?, ?)',
      [evaluatee_id, committee_id]
    );
    const evaluatee = users.find((user) => String(user.id) === String(evaluatee_id));
    const committee = users.find((user) => String(user.id) === String(committee_id));

    if (!evaluatee || evaluatee.role !== 'evaluatee') {
      return fail(res, 400, 'ไม่พบผู้รับการประเมิน');
    }
    if (!committee || committee.role !== 'committee') {
      return fail(res, 400, 'ไม่พบกรรมการ');
    }

    const [result] = await db.query(
      `INSERT INTO assignments (topic_id, evaluatee_id, committee_id, committee_role)
       VALUES (?, ?, ?, ?)`,
      [topic.id, evaluatee_id, committee_id, committee_role]
    );
    ok(res, { id: result.insertId }, 'มอบหมายกรรมการสำเร็จ', 201);
  } catch (err) {
    console.error(err);
    if (err.code === 'ER_DUP_ENTRY') {
      return fail(res, 400, 'มอบหมายซ้ำ');
    }
    fail(res, 500, err.message);
  }
});

router.put('/:id', async (req, res) => {
  try {
    const committeeRole = req.body.committee_role;
    const err = required(req.body, ['committee_role']);
    if (err) return fail(res, 400, err);
    if (!isValidCommitteeRole(committeeRole)) {
      return fail(res, 400, "committee_role ต้องเป็น 'chair' หรือ 'member'");
    }

    const [result] = await db.query(
      'UPDATE assignments SET committee_role = ? WHERE id = ?',
      [committeeRole, req.params.id]
    );
    if (result.affectedRows === 0) {
      const [rows] = await db.query('SELECT id FROM assignments WHERE id = ?', [req.params.id]);
      if (rows.length === 0) {
        return fail(res, 404, 'ไม่พบรายการมอบหมาย');
      }
    }

    ok(res, null, 'แก้ไขการมอบหมายสำเร็จ');
  } catch (err) {
    fail(res, 500, err.message);
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const [result] = await db.query('DELETE FROM assignments WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return fail(res, 404, 'ไม่พบรายการมอบหมาย');
    }

    ok(res, null, 'ลบการมอบหมายสำเร็จ');
  } catch (err) {
    fail(res, 500, err.message);
  }
});

export default router;
