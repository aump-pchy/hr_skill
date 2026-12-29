-- รีเซ็ตรหัสผ่านทุกบัญชีเป็น 1234 (ให้ตรงกับ utils/password.js ที่ใช้ keylen 32)
USE evaluation_db;
UPDATE users SET password_hash = '912f0f6a4606640e:d86114c1ff54fa71e04a4c6109eb5a1b8634626f38db482fb9f07f1418d2d3cc';
SELECT id, username, role FROM users;
