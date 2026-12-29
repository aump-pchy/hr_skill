-- --------------------------------------------------------
-- Host:                         127.0.0.1
-- Server version:               8.4.0 - MySQL Community Server - GPL
-- Server OS:                    Win64
-- HeidiSQL Version:             12.22.0.7382
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- Dumping database structure for evaluation_db
CREATE DATABASE IF NOT EXISTS `evaluation_db` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;
USE `evaluation_db`;

-- Dumping structure for table evaluation_db.assignments
CREATE TABLE IF NOT EXISTS `assignments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `topic_id` int NOT NULL,
  `evaluatee_id` int NOT NULL,
  `committee_id` int NOT NULL,
  `committee_role` enum('chair','member') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'member',
  `status` enum('pending','draft','confirmed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `overall_comment` text COLLATE utf8mb4_unicode_ci,
  `signature_path` varchar(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `confirmed_at` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_assignment` (`topic_id`,`evaluatee_id`,`committee_id`),
  KEY `FK_assignments_users` (`evaluatee_id`),
  KEY `FK_assignments_users_2` (`committee_id`),
  CONSTRAINT `FK_assignments_topics` FOREIGN KEY (`topic_id`) REFERENCES `topics` (`id`) ON DELETE CASCADE,
  CONSTRAINT `FK_assignments_users` FOREIGN KEY (`evaluatee_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `FK_assignments_users_2` FOREIGN KEY (`committee_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table evaluation_db.assignments: ~0 rows (approximately)

-- Dumping structure for table evaluation_db.committee_scores
CREATE TABLE IF NOT EXISTS `committee_scores` (
  `id` int NOT NULL AUTO_INCREMENT,
  `assignment_id` int NOT NULL,
  `indicator_id` int NOT NULL,
  `score` tinyint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_committee_score` (`assignment_id`,`indicator_id`) USING BTREE,
  KEY `FK_committee_scores_indicators` (`indicator_id`),
  CONSTRAINT `FK_committee_scores_assignments` FOREIGN KEY (`assignment_id`) REFERENCES `assignments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `FK_committee_scores_indicators` FOREIGN KEY (`indicator_id`) REFERENCES `indicators` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table evaluation_db.committee_scores: ~0 rows (approximately)

-- Dumping structure for table evaluation_db.evidences
CREATE TABLE IF NOT EXISTS `evidences` (
  `id` int NOT NULL AUTO_INCREMENT,
  `evaluatee_id` int NOT NULL,
  `indicator_id` int NOT NULL,
  `detail` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_path` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime DEFAULT (now()),
  PRIMARY KEY (`id`),
  KEY `FK_evidences_indicators` (`indicator_id`),
  KEY `FK_evidences_users` (`evaluatee_id`),
  CONSTRAINT `FK_evidences_indicators` FOREIGN KEY (`indicator_id`) REFERENCES `indicators` (`id`),
  CONSTRAINT `FK_evidences_users` FOREIGN KEY (`evaluatee_id`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table evaluation_db.evidences: ~0 rows (approximately)

-- Dumping structure for table evaluation_db.indicators
CREATE TABLE IF NOT EXISTS `indicators` (
  `id` int NOT NULL AUTO_INCREMENT,
  `topic_id` int NOT NULL,
  `name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `detail` text COLLATE utf8mb4_unicode_ci,
  `weight` decimal(5,2) NOT NULL DEFAULT '1.00',
  `eval_type` enum('yes_no','scale_4') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'scale_4',
  `evidence_note` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_indicators_topics` (`topic_id`),
  CONSTRAINT `FK_indicators_topics` FOREIGN KEY (`topic_id`) REFERENCES `topics` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table evaluation_db.indicators: ~5 rows (approximately)
INSERT INTO `indicators` (`id`, `topic_id`, `name`, `detail`, `weight`, `eval_type`, `evidence_note`) VALUES
	(1, 1, 'ความสำเร็จของงานตามภาระหน้าที่หลัก', 'ปฏิบัติงานประจำได้ถูกต้อง ครบถ้วน และแล้วเสร็จตามกำหนดเวลาที่ได้รับมอบหมาย', 30.00, 'scale_4', 'แนบไฟล์สรุปผลการปฏิบัติงาน หรือรายงานประจำเดือน (PDF)'),
	(2, 1, 'คุณภาพและความละเอียดรอบคอบของงาน', 'ผลงานมีความถูกต้องแม่นยำ ลดข้อผิดพลาด และสร้างความพึงพอใจแก่ผู้รับบริการ', 25.00, 'scale_4', 'แนบเอกสารตัวอย่างผลงาน หรือผลประเมินความพึงพอใจ'),
	(3, 1, 'การพัฒนาตนเองและทักษะทางวิชาชีพ', 'เข้าร่วมอบรม สัมมนา หรือศึกษาหาความรู้เพิ่มเติมเพื่อนำมาประยุกต์ใช้ในงาน', 20.00, 'scale_4', 'แนบเกียรติบัตร (Certificate) หรือลิงก์เอกสารสรุปการอบรม'),
	(4, 1, 'การรักษาวินัยและจรรยาบรรณในการทำงาน', 'มาปฏิบัติงานตรงเวลา ไม่ขาด ลา มาสายเกินเกณฑ์ที่กำหนด และปฏิบัติตามระเบียบองค์กร', 15.00, 'yes_no', 'แนบรายงานสถิติการลงเวลาปฏิบัติงาน (Time Attendance)'),
	(5, 1, 'การมีส่วนร่วมในกิจกรรมและจิตสาธารณะ', 'ให้ความร่วมมือในกิจกรรมส่วนรวมของหน่วยงาน และทำงานร่วมกับผู้อื่นได้ดี', 10.00, 'yes_no', 'แนบภาพถ่ายกิจกรรม หรือคำสั่งแต่งตั้งคณะทำงาน');

-- Dumping structure for table evaluation_db.self_scores
CREATE TABLE IF NOT EXISTS `self_scores` (
  `id` int NOT NULL AUTO_INCREMENT,
  `evaluatee_id` int NOT NULL,
  `indicator_id` int NOT NULL,
  `score` tinyint NOT NULL,
  `created_at` datetime DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_self` (`evaluatee_id`,`indicator_id`),
  KEY `FK_self_scores_indicators` (`indicator_id`),
  CONSTRAINT `FK_self_scores_indicators` FOREIGN KEY (`indicator_id`) REFERENCES `indicators` (`id`) ON DELETE CASCADE,
  CONSTRAINT `FK_self_scores_users` FOREIGN KEY (`evaluatee_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table evaluation_db.self_scores: ~0 rows (approximately)

-- Dumping structure for table evaluation_db.topics
CREATE TABLE IF NOT EXISTS `topics` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `created_at` datetime DEFAULT (now()),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table evaluation_db.topics: ~0 rows (approximately)
INSERT INTO `topics` (`id`, `title`, `description`, `start_date`, `end_date`, `created_at`) VALUES
	(1, 'การประเมินผลการปฏิบัติงานบุคลากร ประจำปีงบประมาณ 2569 (รอบที่ 1)', 'ประเมินผลสัมฤทธิ์ของงาน พฤติกรรมการปฏิบัติราชการ และการพัฒนาตนเองของบุคลากรสายสนับสนุน', '2026-12-17', '2026-12-31', '2026-12-17 10:33:23');

-- Dumping structure for table evaluation_db.users
CREATE TABLE IF NOT EXISTS `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `position` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role` enum('admin','evaluatee','committee') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `must_change_password` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime DEFAULT (now()),
  PRIMARY KEY (`id`),
  UNIQUE KEY `Index 2` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dumping data for table evaluation_db.users: ~5 rows (approximately)
INSERT INTO `users` (`id`, `username`, `password_hash`, `full_name`, `email`, `phone`, `position`, `role`, `must_change_password`, `created_at`) VALUES
	(1, 'admin', '5addf01b535d5e2fd1db719506033450:b474d9b7a5dd47ef79df93719ab43920196f0fc238ceb330bbb27773c2b21a8b58236e60510bd0ec0a2e6e06f5f25a05bff3bd5be9fb276b1ae8329ff8ae84ee', 'admin', 'admin888@gmail.com', '026-956-9856', 'admin', 'admin', 0, '2026-12-17 10:25:47'),
	(2, 'eva1', '5addf01b535d5e2fd1db719506033450:b474d9b7a5dd47ef79df93719ab43920196f0fc238ceb330bbb27773c2b21a8b58236e60510bd0ec0a2e6e06f5f25a05bff3bd5be9fb276b1ae8329ff8ae84ee', 'นายณัฐพล วงศ์สุวรรณ', 'nattapol.w@example.com', '012-852-9854', 'นักวิชาการคอมพิวเตอร์ปฏิบัติการ', 'evaluatee', 1, '2026-12-17 10:27:42'),
	(3, 'eva2', '5addf01b535d5e2fd1db719506033450:b474d9b7a5dd47ef79df93719ab43920196f0fc238ceb330bbb27773c2b21a8b58236e60510bd0ec0a2e6e06f5f25a05bff3bd5be9fb276b1ae8329ff8ae84ee', 'นางสาวพิมพ์ชนก รัตนโชติ', 'pimchanok.r@example.com', '036-985-6845', 'เจ้าหน้าที่บริหารงานทั่วไป', 'evaluatee', 1, '2026-12-17 10:28:50'),
	(4, 'com1', '5addf01b535d5e2fd1db719506033450:b474d9b7a5dd47ef79df93719ab43920196f0fc238ceb330bbb27773c2b21a8b58236e60510bd0ec0a2e6e06f5f25a05bff3bd5be9fb276b1ae8329ff8ae84ee', 'ผศ.ดร.สมชาย เกียรติไพบูลย์', 'somchai.k@example.com', '098-569-8745', 'หัวหน้าฝ่ายวิชาการ', 'committee', 1, '2026-12-17 10:29:54'),
	(5, 'com2', '5addf01b535d5e2fd1db719506033450:b474d9b7a5dd47ef79df93719ab43920196f0fc238ceb330bbb27773c2b21a8b58236e60510bd0ec0a2e6e06f5f25a05bff3bd5be9fb276b1ae8329ff8ae84ee', 'นางสาวกนกวรรณ ศรีสวัสดิ์', 'kanokwan.s@example.com', '085-945-8623', 'หัวหน้างานทรัพยากรบุคคล', 'committee', 1, '2026-12-17 10:31:35');

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
