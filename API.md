# เอกสารออกแบบ RESTful API ระบบประเมินบุคลากร

## 1. ข้อมูลทั่วไป

| หัวข้อ | รายละเอียด |
|---|---|
| Base URL | `http://localhost:3000/api` |
| รูปแบบข้อมูล | JSON (อัปโหลดไฟล์ใช้ `multipart/form-data` ชื่อช่อง `file`) |
| ไฟล์ที่รับ | PDF, JPG, PNG ไม่เกิน 5 MB |
| รูปแบบวันที่ | `YYYY-MM-DD` |

## 2. ความปลอดภัย

1. เข้าสู่ระบบด้วย `POST /api/auth/login` จะได้ **JWT token** (อายุ 8 ชั่วโมง)
2. ทุก API ยกเว้น login ต้องส่ง token ใน header

```
Authorization: Bearer <token>
```

3. ระบบตรวจสิทธิ์ตาม role

| role | ใช้ได้ |
|---|---|
| admin (งานบุคลากร) | `/users` `/topics` `/indicators` `/assignments` `/reports` |
| committee (กรรมการ) | `/committee` |
| evaluatee (ผู้รับการประเมิน) | `/evaluatee` |
| ทุก role | `/auth/me` `/auth/change-password` |

4. รหัสผ่านเก็บแบบเข้ารหัส (hash) และไม่ส่งกลับใน response
5. กรรมการและผู้รับการประเมินเห็นเฉพาะข้อมูลของตัวเอง (ใช้ id จาก token)

## 3. รูปแบบ Response

สำเร็จ

```json
{ "status": "success", "message": "สำเร็จ", "data": {} }
```

ผิดพลาด

```json
{ "status": "error", "message": "ข้อความบอกสาเหตุ" }
```

## 4. รายการ API

ชนิด Parameter: **path** = ค่าใน URL · **query** = ค่าหลัง `?` · **body** = ข้อมูลที่ส่งไป · `*` = ต้องส่ง

### 4.1 เข้าสู่ระบบ (Auth)

| Method | Endpoint | คำอธิบาย | Parameter | สิทธิ์ | Status |
|---|---|---|---|---|---|
| POST | `/api/auth/login` | เข้าสู่ระบบ รับ token | body: `username*`, `password*` | ไม่ต้องมี token | 200, 401 |
| GET | `/api/auth/me` | ดูข้อมูลผู้ใช้ที่ล็อกอิน | – | ทุก role | 200, 401 |
| PUT | `/api/auth/change-password` | เปลี่ยนรหัสผ่าน | body: `old_password*`, `new_password*` | ทุก role | 200, 400 |

### 4.2 ผู้ใช้ (admin)

| Method | Endpoint | คำอธิบาย | Parameter | สิทธิ์ | Status |
|---|---|---|---|---|---|
| GET | `/api/users` | ดูรายชื่อผู้ใช้ | query: `role` | admin | 200 |
| POST | `/api/users` | เพิ่มผู้ใช้ | body: `username*`, `full_name*`, `role*`, `email`, `phone`, `position` | admin | 201, 400 |
| PUT | `/api/users/:id` | แก้ไขผู้ใช้ | path: `id` · body: `username*`, `full_name*`, `email`, `phone`, `position` | admin | 200, 400, 404 |
| DELETE | `/api/users/:id` | ลบผู้ใช้ | path: `id` | admin | 200, 404 |
| PUT | `/api/users/:id/reset-password` | รีเซ็ตรหัสผ่าน | path: `id` | admin | 200, 404 |

### 4.3 หัวข้อการประเมิน (admin)

| Method | Endpoint | คำอธิบาย | Parameter | สิทธิ์ | Status |
|---|---|---|---|---|---|
| GET | `/api/topics` | ดูหัวข้อทั้งหมด | – | admin | 200 |
| POST | `/api/topics` | เพิ่มหัวข้อ + ช่วงเวลา | body: `title*`, `start_date*`, `end_date*`, `description` | admin | 201, 400 |
| PUT | `/api/topics/:id` | แก้ไขหัวข้อ | path: `id` · body: เหมือน POST | admin | 200, 400, 404 |
| DELETE | `/api/topics/:id` | ลบหัวข้อ | path: `id` | admin | 200, 404 |

### 4.4 ตัวชี้วัด (admin)

| Method | Endpoint | คำอธิบาย | Parameter | สิทธิ์ | Status |
|---|---|---|---|---|---|
| GET | `/api/indicators` | ดูตัวชี้วัดของหัวข้อ | query: `topic_id*` | admin | 200, 400 |
| POST | `/api/indicators` | เพิ่มตัวชี้วัด | body: `topic_id*`, `name*`, `weight*`, `eval_type*` (`yes_no` / `scale_4`), `detail`, `evidence_note` | admin | 201, 400 |
| PUT | `/api/indicators/:id` | แก้ไขตัวชี้วัด | path: `id` · body: `name*`, `weight*`, `eval_type*`, `detail`, `evidence_note` | admin | 200, 400, 404 |
| DELETE | `/api/indicators/:id` | ลบตัวชี้วัด | path: `id` | admin | 200, 404 |

### 4.5 มอบหมายกรรมการ (admin)

| Method | Endpoint | คำอธิบาย | Parameter | สิทธิ์ | Status |
|---|---|---|---|---|---|
| GET | `/api/assignments` | ดูการมอบหมาย | query: `topic_id*` | admin | 200, 400 |
| POST | `/api/assignments` | มอบหมายกรรมการ | body: `topic_id*`, `evaluatee_id*`, `committee_id*`, `committee_role*` (`chair` / `member`) | admin | 201, 400 |
| PUT | `/api/assignments/:id` | เปลี่ยนบทบาทกรรมการ | path: `id` · body: `committee_role*` | admin | 200, 400, 404 |
| DELETE | `/api/assignments/:id` | ยกเลิกการมอบหมาย | path: `id` | admin | 200, 404 |

### 4.6 รายงาน (admin)

| Method | Endpoint | คำอธิบาย | Parameter | สิทธิ์ | Status |
|---|---|---|---|---|---|
| GET | `/api/reports/dashboard` | ตัวเลขสรุปหน้า Dashboard | – | admin | 200 |
| GET | `/api/reports/progress` | ความคืบหน้ารายคน | query: `topic_id*` | admin | 200, 400 |
| GET | `/api/reports/evaluatees/:id` | ผลประเมินรายบุคคล | path: `id` · query: `topic_id*` | admin | 200, 400, 404 |

### 4.7 กรรมการ (committee)

| Method | Endpoint | คำอธิบาย | Parameter | สิทธิ์ | Status |
|---|---|---|---|---|---|
| GET | `/api/committee/assignments` | ดูรายชื่อคนที่ต้องประเมิน | – | committee | 200 |
| GET | `/api/committee/assignments/:id` | ดูตัวชี้วัด หลักฐาน และคะแนน | path: `id` | committee | 200, 404 |
| PUT | `/api/committee/assignments/:id/scores` | บันทึกคะแนน + ความเห็น | path: `id` · body: `scores*` [{`indicator_id`, `score`}], `overall_comment` | committee | 200, 400, 403 |
| POST | `/api/committee/assignments/:id/signature` | แนบลายเซ็น | path: `id` · form-data: `file*` | committee | 200, 400, 403 |
| PUT | `/api/committee/assignments/:id/confirm` | ยืนยันผล (แก้ไขไม่ได้อีก) | path: `id` | committee | 200, 400, 403 |

### 4.8 ผู้รับการประเมิน (evaluatee)

| Method | Endpoint | คำอธิบาย | Parameter | สิทธิ์ | Status |
|---|---|---|---|---|---|
| PUT | `/api/evaluatee/profile` | แก้ไขข้อมูลส่วนตัว | body: `full_name*`, `email*`, `phone`, `position` | evaluatee | 200, 400 |
| GET | `/api/evaluatee/indicators` | ดูตัวชี้วัดของหัวข้อที่เปิดอยู่ | – | evaluatee | 200, 404 |
| PUT | `/api/evaluatee/self-scores/:indicatorId` | ประเมินตนเอง | path: `indicatorId` · body: `score*` | evaluatee | 200, 400, 404 |
| POST | `/api/evaluatee/evidences` | แนบหลักฐาน | form-data: `indicator_id*`, `detail*`, `url`, `file` | evaluatee | 201, 400 |
| DELETE | `/api/evaluatee/evidences/:id` | ลบหลักฐาน | path: `id` | evaluatee | 200, 404 |
| GET | `/api/evaluatee/comments` | ดูผลและความเห็นกรรมการ | – | evaluatee | 200 |

ช่วงคะแนน: `scale_4` = 1–4 · `yes_no` = 0 หรือ 1

## 5. ตัวอย่าง Request / Response

### POST /api/auth/login → 200

Request

```json
{ "username": "admin", "password": "1234" }
```

Response

```json
{
  "status": "success",
  "message": "เข้าสู่ระบบสำเร็จ",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": { "id": 1, "username": "admin", "full_name": "ผู้ดูแลระบบ", "role": "admin", "must_change_password": 0 }
  }
}
```

### GET /api/topics → 200

```json
{
  "status": "success",
  "message": "สำเร็จ",
  "data": [
    { "id": 1, "title": "ประเมินครู ภาคเรียนที่ 2/2569", "start_date": "2027-01-05", "end_date": "2027-01-31", "is_open": 1 }
  ]
}
```

### POST /api/topics → 201

Request

```json
{ "title": "ประเมินครู ภาคเรียนที่ 2/2569", "start_date": "2027-01-05", "end_date": "2027-01-31" }
```

Response

```json
{ "status": "success", "message": "เพิ่มหัวข้อสำเร็จ", "data": { "id": 1 } }
```

### PUT /api/committee/assignments/5/scores → 200

Request

```json
{
  "scores": [ { "indicator_id": 1, "score": 4 }, { "indicator_id": 2, "score": 1 } ],
  "overall_comment": "ผลงานดี"
}
```

Response

```json
{ "status": "success", "message": "บันทึกคะแนนสำเร็จ", "data": null }
```

### DELETE /api/topics/1 → 200

```json
{ "status": "success", "message": "ลบหัวข้อสำเร็จ", "data": null }
```

## 6. การจัดการ Error

| Status | ความหมาย | ตัวอย่าง message |
|---|---|---|
| 400 | ข้อมูลไม่ครบหรือไม่ถูกต้อง | กรุณากรอก: title, start_date |
| 401 | ไม่มี token / token หมดอายุ / รหัสผ่านผิด | กรุณาเข้าสู่ระบบ |
| 403 | ไม่มีสิทธิ์ หรือยืนยันผลแล้ว | ไม่มีสิทธิ์เข้าถึง |
| 404 | ไม่พบข้อมูล | ไม่พบหัวข้อ |
| 500 | ระบบผิดพลาด | เกิดข้อผิดพลาดในระบบ |

### ตัวอย่าง 400: POST /api/topics ไม่ส่ง title

```json
{ "status": "error", "message": "กรุณากรอก: title" }
```

### ตัวอย่าง 401: GET /api/topics ไม่ส่ง token

```json
{ "status": "error", "message": "กรุณาเข้าสู่ระบบ" }
```

### ตัวอย่าง 404: PUT /api/topics/99 ไม่มีหัวข้อนี้

```json
{ "status": "error", "message": "ไม่พบหัวข้อ" }
```
