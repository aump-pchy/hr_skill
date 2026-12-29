// Dashboard ของ admin: นับจำนวน + ความคืบหน้าการประเมินตนเอง (5.1.10)
import express from 'express';
import db from '../config/db.js';
import { ok, fail } from '../utils/response.js';
import { auth, allow } from '../middleware/auth.js';

const router = express.Router();
router.use(auth, allow('admin'));

router.get('/', async (req, res) => {
  try {
    // 1) นับกรรมการ และผู้รับการประเมิน
    const [[committee]] = await db.query("SELECT COUNT(*) AS total FROM users WHERE role = 'committee'");
    const [[evaluatee]] = await db.query("SELECT COUNT(*) AS total FROM users WHERE role = 'evaluatee'");

    // 2) นับงานมอบหมายแยกตามสถานะ
    const [statusRows] = await db.query('SELECT status, COUNT(*) AS total FROM assignments GROUP BY status');
    const status_counts = { pending: 0, draft: 0, confirmed: 0 };
    for (const row of statusRows) status_counts[row.status] = row.total;

    // 3) ความคืบหน้าประเมินตนเอง: ทำไปกี่ตัวชี้วัด จากทั้งหมดในรอบที่เปิดอยู่
    const [progress] = await db.query(
      `SELECT u.id, u.full_name,
              COUNT(DISTINCT i.id) AS total_indicators,
              COUNT(DISTINCT ss.indicator_id) AS completed_indicators
       FROM users u
       JOIN topics t ON CURDATE() BETWEEN t.start_date AND t.end_date
       JOIN indicators i ON i.topic_id = t.id
       LEFT JOIN self_scores ss ON ss.indicator_id = i.id AND ss.evaluatee_id = u.id
       WHERE u.role = 'evaluatee'
       GROUP BY u.id, u.full_name
       ORDER BY u.full_name`
    );
    for (const p of progress) {
      p.percent = Math.round((p.completed_indicators / p.total_indicators) * 100);
    }

    // 4) แต่ละคนถูกมอบหมายกี่งาน ยืนยันแล้วกี่งาน
    const [jobs] = await db.query(
      `SELECT evaluatee_id, COUNT(*) AS total,
              SUM(status = 'confirmed') AS done
       FROM assignments
       GROUP BY evaluatee_id`
    );

    return ok(res, {
      committee_count: committee.total,
      personnel_count: evaluatee.total,
      status_counts,
      indicator_progress: progress,
      evaluatee_status: {
        self_assessment_count: progress.filter((p) => p.percent === 100).length,
        committee_completed_count: jobs.filter((j) => Number(j.done) === j.total).length,
        committee_pending_count: jobs.filter((j) => Number(j.done) < j.total).length
      }
    });
  } catch (err) {
    return fail(res, 500, err.message);
  }
});

export default router;
