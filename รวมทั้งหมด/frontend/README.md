# Frontend ระบบประเมินบุคลากร

Frontend นี้เป็นเว็บแอปสำหรับระบบประเมินบุคลากร แบ่งการใช้งานตามบทบาทเป็นผู้ดูแลระบบ (admin), กรรมการ (committee) และผู้รับการประเมิน (evaluatee)

## เทคโนโลยีและภาพรวม

- **Vue 3** ใช้สร้างหน้าจอด้วย Single-File Components (`.vue`) ซึ่งมีส่วน `<script setup>` สำหรับ state และฟังก์ชัน กับ `<template>` สำหรับ UI
- **Vue Router** จัดการ URL และเปลี่ยนหน้าภายในเว็บ
- **Axios** ส่งคำขอไปยัง backend REST API
- **Tailwind CSS** จัดรูปแบบหน้าจอ โดยมีคลาสที่ใช้ซ้ำกำหนดไว้ใน `src/style.css`
- **Vite** ใช้รัน development server และสร้างไฟล์สำหรับ deploy

โดยทั่วไปแต่ละหน้าจะโหลดข้อมูลจาก API มาเก็บใน `ref()`, ใช้ `computed()` คำนวณค่าที่ขึ้นกับ state และแสดงผลผ่าน template เมื่อผู้ใช้ทำรายการสำเร็จ หน้าจะโหลดข้อมูลใหม่หรืออัปเดต state ให้ตรงกับผลลัพธ์จาก backend

## การตั้งค่าและคำสั่ง

ติดตั้ง dependencies จากโฟลเดอร์ `frontend`:

```sh
npm install
```

กำหนดตัวแปร `VITE_API_URL` ในไฟล์ environment สำหรับเครื่องที่ใช้รัน โดยให้เป็น URL หลักของ backend และไม่ต้องใส่ `/api` ต่อท้าย เพราะ `src/api.js` เติมส่วนนี้ให้อัตโนมัติ

```env
VITE_API_URL=http://localhost:3000
```

คำสั่งที่ใช้บ่อย:

```sh
npm run dev      # รันเว็บสำหรับพัฒนา
npm run build    # ตรวจและสร้างไฟล์ production ใน dist/
npm run preview  # ดูตัวอย่างไฟล์ production ที่ build แล้ว
```

## โครงสร้างไฟล์สำคัญ

| ไฟล์/โฟลเดอร์ | หน้าที่ |
| --- | --- |
| `index.html` | HTML ตั้งต้น มี element `#app` ซึ่งเป็นตำแหน่งแสดง Vue app |
| `src/main.js` | สร้าง Vue app โหลด stylesheet และติดตั้ง router ก่อน mount ที่ `#app` |
| `src/App.vue` | โครงหน้าหลัก แถบนำทาง เมนูตามบทบาท ชื่อผู้ใช้ และปุ่มออกจากระบบ |
| `src/router/index.js` | ประกาศ URL ของแต่ละหน้าและตรวจการเข้าถึงก่อนเปลี่ยน route |
| `src/api.js` | สร้าง Axios client แนบ token จัดการ session หมดอายุ แปลง error และสร้าง URL สำหรับไฟล์ |
| `src/auth.js` | บันทึก/อ่าน/แก้ไขข้อมูลผู้ใช้และ token ใน `localStorage`, ออกจากระบบ และเลือกหน้าแรกตาม role |
| `src/style.css` | โหลด Tailwind และกำหนดคลาส UI ที่ใช้ซ้ำ เช่น `.page`, `.card`, `.btn`, `.input`, `.tbl` |
| `src/views/` | Vue pages แยกตามประเภทผู้ใช้ |
| `src/assets/` | ไฟล์ภาพและ assets ที่อ้างจาก source code |
| `public/` | ไฟล์ static ที่ให้บริการตรง เช่น favicon และ icons |
| `vite.config.js` | ตั้งค่า Vue และ Tailwind plugins ของ Vite |

## การเริ่มต้นแอปและการเข้าสู่ระบบ

1. `src/main.js` เริ่ม Vue app และแสดง `App.vue`
2. `App.vue` ดู route ปัจจุบันและข้อมูลผู้ใช้ เพื่อเลือกแสดงเมนูที่ตรงกับ role
3. `src/router/index.js` ป้องกันการเข้า route ที่ต้องล็อกอิน หากไม่มี user/token จะส่งไป `/login`
4. ถ้าบัญชีถูกตั้งให้เปลี่ยนรหัสผ่าน ระบบจะพาไป `/change-password` ก่อน
5. เมื่อ API ตอบกลับ `401` ตัว interceptor ใน `src/api.js` จะล้างข้อมูลล็อกอินและพากลับหน้า login

การตรวจ role ใน router ใช้ควบคุมการนำทางและ UI ฝั่ง frontend เท่านั้น การอนุญาตเข้าถึงข้อมูลจริงต้องตรวจซ้ำที่ backend ด้วย

`src/auth.js` เก็บ token และข้อมูลผู้ใช้ใน `localStorage`:

- `saveLogin` เก็บข้อมูลหลังล็อกอิน
- `getToken` และ `getUser` อ่านข้อมูลสำหรับ API และ UI
- `updateUser` ปรับข้อมูลผู้ใช้ที่เก็บไว้ เช่น ชื่อหรือสถานะการเปลี่ยนรหัสผ่าน
- `logout` ลบข้อมูลล็อกอิน
- `homePath` คืน URL หน้าแรกตาม role

## URL และหน้าตามบทบาท

### หน้าทั่วไป

| URL | ไฟล์ | หน้าที่ |
| --- | --- | --- |
| `/login` | `src/views/LoginView.vue` | รับชื่อผู้ใช้และรหัสผ่าน ส่งไปตรวจสอบที่ `/auth/login` และจัดเก็บ token เมื่อสำเร็จ |
| `/change-password` | `src/views/ChangePasswordView.vue` | เปลี่ยนรหัสผ่าน ตรวจความยาวขั้นต่ำ 6 ตัวและตรวจว่ารหัสยืนยันตรงกัน |

### Admin

| URL | ไฟล์ | หน้าที่ |
| --- | --- | --- |
| `/admin/dashboard` | `src/views/admin/DashboardView.vue` | แสดงจำนวนผู้ใช้ สถานะงานประเมิน และความคืบหน้าตามตัวชี้วัด เรียกข้อมูลจาก `/dashboard` |
| `/admin/users` | `src/views/admin/UsersView.vue` | เพิ่ม แก้ไข ลบผู้ใช้ผู้รับการประเมิน/กรรมการ และรีเซ็ตรหัสผ่าน |
| `/admin/topics` | `src/views/admin/TopicsView.vue` | เพิ่ม แก้ไข ลบหัวข้อ กำหนดรายละเอียดและช่วงเวลาเปิดประเมิน |
| `/admin/topics/:id/indicators` | `src/views/admin/IndicatorsView.vue` | จัดการตัวชี้วัดของหัวข้อ เช่น ชื่อ รายละเอียด น้ำหนัก รูปแบบคะแนน และหลักฐานที่ต้องการ |
| `/admin/assignments` | `src/views/admin/AssignmentsView.vue` | มอบหมายกรรมการให้ผู้รับการประเมินตามหัวข้อ เปลี่ยนบทบาท และยกเลิกการมอบหมาย |
| `/admin/report` | `src/views/admin/ReportView.vue` | เลือกหัวข้อและผู้รับการประเมินเพื่อดูคะแนน สถานะ และพิมพ์รายงาน |

รายละเอียดเพิ่มเติม:

- **Dashboard** สร้างการ์ดสรุปจากข้อมูลที่ backend ส่งมา และมีปุ่มโหลดข้อมูลใหม่
- **Users** สลับดูผู้ใช้ตาม role; เมื่อเพิ่มบัญชีจะแสดงข้อมูลรหัสผ่านเริ่มต้นตามข้อความในหน้า
- **Topics** ตรวจว่ากรอกชื่อและวันที่ครบ และวันเริ่มไม่อยู่หลังวันสิ้นสุด
- **Indicators** ใช้ `:id` จาก URL เพื่อรู้ว่ากำลังแก้ตัวชี้วัดของหัวข้อใด รูปแบบคะแนนมี `scale_4` และ `yes_no`
- **Assignments** เลือกเฉพาะหัวข้อที่เปิดอยู่ ระบุผู้รับการประเมิน กรรมการ และบทบาท
- **Report** เลือกตัวกรองก่อนโหลดรายงาน และใช้ `window.print()` เพื่อพิมพ์หรือบันทึก PDF

### Committee

| URL | ไฟล์ | หน้าที่ |
| --- | --- | --- |
| `/committee` | `src/views/committee/ListView.vue` | แสดงรายการประเมินที่ได้รับมอบหมาย พร้อมสถานะและทางลัดไปประเมิน/ดูผล |
| `/committee/:id` | `src/views/committee/EvaluateView.vue` | กรอกคะแนนและความคิดเห็น บันทึกร่าง หรือยืนยันพร้อมลายเซ็น |
| `/committee/:id/result` | `src/views/committee/ResultView.vue` | อ่านผลคะแนน ความคิดเห็น หลักฐาน และเปิดลายเซ็น |

ในหน้า Evaluate:

- โหลด assignment และตัวชี้วัดจาก `/committee/assignments/:id`
- กรอกคะแนนต่อหนึ่งตัวชี้วัด โดยตัวเลือกขึ้นกับ `eval_type`
- `committee_role` เป็นบทบาทจากการมอบหมาย: `chair` แสดงเป็น “ประธาน” และ `member` แสดงเป็น “กรรมการร่วม”
- ความคิดเห็นสรุปถูกบันทึกกับ assignment ของหัวข้อนั้น
- ลายเซ็นใช้วิธีแนบไฟล์ภาพ PNG หรือ JPG เท่านั้น และมีภาพตัวอย่างก่อนบันทึก
- **บันทึกร่าง** ส่งคะแนน ความคิดเห็น และไฟล์ลายเซ็นที่เลือก (ถ้ามี) ไปบันทึก ลายเซ็นที่บันทึกแล้วจะถูกโหลดกลับมาแสดงเมื่อเปิด assignment อีกครั้ง
- **ยืนยันผลประเมิน** บันทึกข้อมูลล่าสุดและส่งลายเซ็น จากนั้นโหลด assignment ใหม่เพื่อแสดงสถานะและลายเซ็นที่ยืนยันแล้ว
- เมื่อยืนยันแล้ว ช่องแก้ไขจะถูกปิด

หน้า Result โหลดข้อมูลจาก assignment เดียวกัน แสดงคะแนนแบบอ่านอย่างเดียว พร้อมลิงก์เปิดไฟล์หลักฐานและลายเซ็นเมื่อมีข้อมูล

### Evaluatee

| URL | ไฟล์ | หน้าที่ |
| --- | --- | --- |
| `/evaluatee` | `src/views/evaluatee/IndicatorsView.vue` | ดูหัวข้อและตัวชี้วัด บันทึกคะแนนตนเอง เพิ่ม/ลบหลักฐาน และไปหน้าพิมพ์ |
| `/evaluatee/profile` | `src/views/evaluatee/ProfileView.vue` | ดูและแก้ไขชื่อ อีเมล โทรศัพท์ และตำแหน่ง |
| `/evaluatee/comments` | `src/views/evaluatee/CommentsView.vue` | เลือกหัวข้อจาก dropdown เพื่อดูความคิดเห็นและสถานะของกรรมการในหัวข้อนั้น |
| `/evaluatee/print` | `src/views/evaluatee/PrintView.vue` | แสดงแบบรายงานประเมินตนเองที่พิมพ์หรือบันทึกเป็น PDF ได้ |

รายละเอียดเพิ่มเติม:

- หน้า **Indicators** โหลดหัวข้อที่เปิดและตัวชี้วัด สามารถให้คะแนนตนเองตามรูปแบบคะแนนที่กำหนด
- หลักฐานแต่ละรายการมีรายละเอียด และแนบไฟล์หรือ URL ได้ โดยเพิ่มและลบผ่าน API
- แถบความคืบหน้าคิดจากจำนวนตัวชี้วัดที่มีคะแนนตนเองเทียบกับตัวชี้วัดทั้งหมด
- **Comments** จัดกลุ่มรายการตาม `topic_id` และตั้งหัวข้อแรกเป็นค่าเริ่มต้น หากมีหลายหัวข้อสามารถเลือกดูทีละหัวข้อได้
- **Print** โหลดข้อมูลผู้ใช้และตัวชี้วัดพร้อมกัน แล้วใช้รูปแบบการพิมพ์ของเบราว์เซอร์

## รูปแบบ API และ UI ที่ใช้ร่วมกัน

- ทุก View เรียก API ผ่าน `src/api.js` แทนการสร้าง Axios client แยกในแต่ละหน้า
- เมื่อ API ล้มเหลว หน้าแสดงข้อความจาก `errorMessage()` และข้อความสำเร็จจาก backend หลังบันทึก
- `onMounted()` ใช้โหลดข้อมูลเมื่อเปิดหน้า, `watch()` ใช้โหลดซ้ำเมื่อ route หรือโหมดเปลี่ยน และ `computed()` ใช้คำนวณค่าที่ตาม state
- `v-model` เชื่อม input/select กับ state; `v-if` แสดง UI ตามสถานะ; `v-for` แสดงรายการจาก API
- `fileUrl()` ใช้ประกอบ URL สำหรับเปิดไฟล์ที่ backend ให้บริการ
- ปุ่มพิมพ์มีคลาส `no-print` ในส่วนควบคุม และ CSS สำหรับ print ซ่อนเมนูที่ไม่ต้องการพิมพ์

## Assets

- `src/assets/` เก็บ assets ที่ import จาก Vue components
- `public/` เก็บไฟล์ static เช่น `favicon.svg` และ `icons.svg`
- ไฟล์ `vue.svg`, `vite.svg` และ `hero.png` ใน `src/assets/` เป็นไฟล์ภาพประกอบ; หากไม่มีการ import จาก source ปัจจุบันก็ไม่ถูกนำเข้า bundle โดยอัตโนมัติ

## อธิบายโค้ดแต่ละไฟล์

ส่วนนี้อธิบายว่าแต่ละไฟล์ทำงานอย่างไร และฟังก์ชันสำคัญมีหน้าที่อะไร โดยคำว่า “เรียก API” หมายถึงส่งคำขอจากหน้าเว็บไปให้ backend อ่านหรือบันทึกข้อมูล

### ไฟล์เริ่มต้นและไฟล์กลาง

#### `index.html`

- เป็น HTML หน้าตั้งต้นที่เบราว์เซอร์เปิด
- `<div id="app"></div>` เป็นพื้นที่ว่างที่ Vue จะนำหน้าเว็บทั้งหมดมาแสดง
- `<script type="module" src="/src/main.js"></script>` โหลดไฟล์ JavaScript จุดเริ่มของแอป
- `meta viewport` ช่วยให้หน้าเว็บแสดงผลเหมาะสมบนโทรศัพท์

#### `src/main.js`

1. `createApp(App)` สร้าง Vue application โดยใช้ `App.vue` เป็น component หลัก
2. `.use(router)` เปิดใช้งานระบบเปลี่ยนหน้า
3. `.mount('#app')` นำแอปไปแสดงใน `<div id="app">`
4. โหลด `style.css` เพื่อใช้รูปแบบหน้าจอร่วมกัน

#### `src/App.vue`

- ใช้ `useRoute()` อ่าน URL ปัจจุบัน และ `useRouter()` สำหรับเปลี่ยน URL
- `user` อ่านข้อมูลผู้ใช้จาก `localStorage` เพื่อเลือกแสดงเมนูตาม role
- `<nav v-if="...">` แสดงแถบเมนูเมื่อผู้ใช้ล็อกอินและไม่ได้อยู่หน้า login
- `<template v-if="user.role === ...">` แสดงเฉพาะเมนูของบทบาทนั้น
- `<RouterView />` เป็นตำแหน่งที่ router นำหน้าปัจจุบันมาแสดง
- `signOut()` ลบ token และข้อมูลผู้ใช้ แล้วนำทางกลับ `/login`

#### `src/router/index.js`

- `routes` จับคู่ URL กับ Vue component แต่ละหน้า
- `component: () => import(...)` โหลดหน้าเมื่อจำเป็น ช่วยไม่ต้องโหลดทุกหน้าในครั้งเดียว
- `:id` ใน URL เช่น `/committee/:id` คือค่าที่เปลี่ยนได้ตามรายการที่เปิด
- `meta.role` ระบุว่าหน้านั้นให้ role ใดเข้าได้ ส่วน `meta.public` ใช้กับหน้าที่ไม่ต้องล็อกอิน
- `beforeEach()` ทำงานก่อนเปลี่ยนหน้า:
  1. อนุญาตหน้า public เช่น login
  2. ถ้าไม่มีข้อมูลผู้ใช้หรือ token ให้ไปหน้า login
  3. ถ้าบัญชีต้องเปลี่ยนรหัสผ่าน ให้ไป `/change-password`
  4. ถ้า role ไม่ตรงกับหน้าที่ขอ ให้กลับไปหน้าแรกของ role นั้น
- การตรวจใน router เป็นการควบคุมการนำทางฝั่งเว็บ ไม่ใช่การป้องกัน API แทน backend

#### `src/api.js`

- อ่าน URL backend จาก `VITE_API_URL` แล้วสร้าง Axios client ที่มี base URL เป็น `${VITE_API_URL}/api`
- request interceptor อ่าน token แล้วแนบใน header `Authorization: Bearer ...`
- response interceptor คืน response ปกติเมื่อสำเร็จ
- หากได้ HTTP `401` จาก API ที่ไม่ใช่ login จะล้างข้อมูลล็อกอินและกลับไปหน้า login
- `errorMessage(err)` เลือกข้อความผิดพลาดจาก backend ก่อน หากไม่มีจึงใช้ข้อความจาก error
- `fileUrl(fileName)` สร้าง URL สำหรับเปิดไฟล์ที่ backend ให้บริการ

#### `src/auth.js`

- `saveLogin(token, user)` เก็บ token และข้อมูลผู้ใช้เป็นข้อความ JSON ใน `localStorage`
- `getToken()` อ่าน token เพื่อให้ `api.js` แนบไปกับ request
- `getUser()` อ่านข้อความ JSON แล้วแปลงกลับเป็น object ผู้ใช้
- `updateUser(changes)` รวมข้อมูลที่เปลี่ยนเข้ากับข้อมูลเดิม เช่น เปลี่ยนชื่อหรือสถานะบังคับเปลี่ยนรหัสผ่าน
- `logout()` ลบข้อมูล token และ user
- `homePath(role)` เลือกหน้าแรกตาม role; role ที่ไม่รู้จักจะกลับหน้า login

#### `src/style.css`

- `@import "tailwindcss"` โหลด utility classes ของ Tailwind
- `@layer components` รวมคลาส UI ที่ใช้ซ้ำ เช่น `.page`, `.card`, `.input`, `.btn`, `.link` และ `.tbl`
- คลาสเหล่านี้ช่วยให้หลายหน้าใช้รูปแบบปุ่ม ตาราง และกล่องข้อมูลไปในทิศทางเดียวกัน
- `.router-link-active` ทำให้ลิงก์ของหน้าปัจจุบันเด่นขึ้น
- `@media print` ซ่อน element ที่มี `.no-print` เมื่อสั่งพิมพ์

#### `vite.config.js`

- `defineConfig()` กำหนดค่าของ Vite
- `vue()` เปิดการแปลงไฟล์ Vue `.vue`
- `tailwindcss()` เปิดใช้งาน Tailwind ผ่าน Vite
- `server.host: true` อนุญาตให้ development server เข้าถึงได้จาก network interface ของเครื่อง

### หน้าทั่วไป

#### `src/views/LoginView.vue`

- `username`, `password` เก็บค่าจากช่องกรอก ส่วน `error` เก็บข้อความผิดพลาด
- `@submit.prevent="login"` เรียก `login()` เมื่อส่งฟอร์ม และป้องกัน browser reload
- `login()` ตรวจว่ากรอกชื่อผู้ใช้กับรหัสผ่านก่อน แล้วส่ง `POST /auth/login`
- เมื่อสำเร็จจะแยก `token` และ `user` จาก response เรียก `saveLogin()` แล้วนำทางตามสถานะเปลี่ยนรหัสผ่านและ role
- เมื่อไม่สำเร็จใช้ `errorMessage()` แสดงข้อความในหน้า
- `v-model.trim` เชื่อมช่องชื่อผู้ใช้กับ state และตัดช่องว่างหัวท้าย; รหัสผ่านไม่ trim

#### `src/views/ChangePasswordView.vue`

- `form` เก็บรหัสผ่านเดิม รหัสผ่านใหม่ และค่าที่ใช้ยืนยัน
- `save()` ตรวจว่ารหัสใหม่ยาวอย่างน้อย 6 ตัว และยืนยันตรงกัน
- เมื่อผ่านการตรวจจะส่ง `PUT /auth/change-password` โดยไม่ส่งช่องยืนยันไป backend
- เมื่อสำเร็จจะปรับ `must_change_password` ที่เก็บไว้ในเครื่อง แล้วพาไปหน้าแรกของผู้ใช้
- `required`, `minlength` และ `autocomplete` ช่วยตรวจฟอร์มและช่วยการกรอกรหัสผ่านของ browser

### หน้าของ Admin

#### `src/views/admin/DashboardView.vue`

- `dashboard` เป็นข้อมูลสรุปเริ่มต้น เพื่อให้ template มีค่าที่แสดงได้ระหว่างรอ API
- `userStats`, `assignmentStatuses` และ `evaluateeStatuses` ใช้ `computed()` สร้างกลุ่มการ์ดจากข้อมูล dashboard
- `load()` เรียก `GET /dashboard`, เก็บผลลง `dashboard` และจัดการ loading/error
- `onMounted(load)` เรียกโหลดครั้งแรกเมื่อเปิดหน้า
- ปุ่มรีเฟรชเรียก `load()` ซ้ำ
- `v-for` สร้างการ์ดตามข้อมูลใน array; progress bar กำหนดความกว้างจากเปอร์เซ็นต์ของแต่ละคน

#### `src/views/admin/UsersView.vue`

- `role` กำหนดว่ากำลังดูผู้รับการประเมินหรือกรรมการ
- `emptyForm()` สร้างแบบฟอร์มว่าง ส่วน `form` เก็บค่าที่กรอกหรือกำลังแก้ไข
- `load()` เรียก `GET /users?role=...` แล้วนำรายชื่อมาแสดง
- `edit(user)` คัดลอกข้อมูลแถวที่เลือกลงแบบฟอร์ม
- `reset()` ออกจากโหมดแก้ไขและล้างค่าฟอร์ม
- `save()` เลือก `POST /users` เมื่อเพิ่มใหม่ หรือ `PUT /users/:id` เมื่อแก้ไข จากนั้นโหลดรายการใหม่
- `remove(user)` ขอคำยืนยันก่อนส่ง `DELETE /users/:id`
- `resetPassword(user)` ขอคำยืนยันก่อนส่ง `PUT /users/:id/reset-password`
- ปุ่มเลือก role จะล้างโหมดแก้ไขและโหลดรายชื่อของ role ที่เลือกใหม่

#### `src/views/admin/TopicsView.vue`

- `rows` เก็บรายการหัวข้อ และ `form` เก็บค่าหัวข้อที่กำลังเพิ่มหรือแก้ไข
- `load()` เรียก `GET /topics`
- `edit(topic)` นำข้อมูลหัวข้อมาเติมฟอร์ม และตัดวันที่ให้อยู่ในรูปแบบ `YYYY-MM-DD`
- `save()` ตรวจชื่อและวันที่ ตรวจว่าวันเริ่มไม่อยู่หลังวันสิ้นสุด แล้วเลือก `POST /topics` หรือ `PUT /topics/:id`
- `remove(topic)` ขอคำยืนยันก่อนลบด้วย `DELETE /topics/:id`
- ลิงก์ตัวชี้วัดส่ง id ของหัวข้อไปหน้า `/admin/topics/:id/indicators`

#### `src/views/admin/IndicatorsView.vue`

- `route.params.id` เป็น id ของหัวข้อที่กำลังจัดการ
- `emptyForm()` สร้างข้อมูลตัวชี้วัดเริ่มต้น โดยค่าเริ่มต้นเป็นคะแนนแบบ `scale_4`
- `load()` โหลดตัวชี้วัดและหัวข้อพร้อมกันด้วย `Promise.all()`
- `loadRequest` ใช้เลขคำขอแยกการโหลดแต่ละครั้ง ป้องกัน response เก่ามาเขียนทับข้อมูลของหัวข้อใหม่
- `edit(indicator)` เติมฟอร์มด้วยข้อมูลเดิม; `reset()` ล้างฟอร์มและออกจากโหมดแก้ไข
- `save()` ตรวจชื่อและน้ำหนัก แล้วเรียก `POST /indicators` หรือ `PUT /indicators/:id`
- `remove(indicator)` ขอคำยืนยันก่อน `DELETE /indicators/:id`
- `watch()` เฝ้าดู id ใน URL; เมื่อเปลี่ยนหัวข้อจะล้างฟอร์มและโหลดข้อมูลใหม่
- ใน template เลือกรูปแบบคะแนนได้ระหว่าง `scale_4` และ `yes_no`

#### `src/views/admin/AssignmentsView.vue`

- `topics`, `evaluatees`, `committees` เก็บตัวเลือกสำหรับหัวข้อ ผู้รับการประเมิน และกรรมการ
- `activeTopicId` เป็นหัวข้อที่เลือก; `activeTopic` ค้น object ของหัวข้อนั้นจากรายการด้วย `computed()`
- `load()` โหลดหัวข้อและผู้ใช้สามชุดพร้อมกัน จากนั้นเลือกหัวข้อเปิดล่าสุดและโหลด assignment
- `loadAssignments()` เรียก `GET /assignments?topic_id=...`
- `selectTopic(topicId)` เปลี่ยนหัวข้อ ล้างฟอร์ม และโหลดรายการมอบหมายของหัวข้อใหม่
- `createAssignment()` ตรวจว่ามีการเลือกผู้ใช้ครบ ตรวจ id ว่าเป็นจำนวนเต็มบวก และป้องกันกรรมการคนเดิมซ้ำก่อน `POST /assignments`
- `changeRole()` ส่ง `PUT /assignments/:id` เพื่อเปลี่ยน `committee_role`; หากผิดพลาดจะโหลดข้อมูลเดิมกลับมา
- `remove()` ขอคำยืนยันก่อนยกเลิกด้วย `DELETE /assignments/:id`
- บทบาท `chair` หมายถึงประธาน และ `member` หมายถึงกรรมการร่วม

#### `src/views/admin/ReportView.vue`

- `loadFilters()` โหลดตัวเลือกหัวข้อและผู้รับการประเมินจาก API สองรายการพร้อมกัน
- `loadReport()` ตรวจว่าผู้ใช้เลือกตัวกรองครบ แล้วเรียก `GET /report` พร้อม `topic_id` และ `evaluatee_id`
- `statusText` แปลงสถานะระบบเป็นข้อความภาษาไทย; `statusClass` เลือกสีตามสถานะ
- `formatScore()` แปลงคะแนน `yes_no` ให้เป็น “มี/ไม่มี” และแสดง `-` เมื่อไม่มีคะแนน
- `committeeScore(indicatorId)` รวมคะแนนกรรมการของตัวชี้วัดเดียวกัน แล้วคำนวณค่าเฉลี่ย
- `printReport()` เรียก `window.print()` เพื่อเปิดหน้าต่างพิมพ์ของ browser

### หน้าของ Committee

#### `src/views/committee/ListView.vue`

- `loadAssignments()` เรียก `GET /committee/assignments` เพื่อโหลดงานที่กรรมการล็อกอินได้รับมอบหมาย
- `loading` ควบคุมข้อความระหว่างโหลด; `error` แสดงปัญหาจาก API
- `statusText` แปลงสถานะเป็นข้อความสำหรับตาราง
- ลิงก์ “ประเมิน” ไป `/committee/:id`; “ดูผล” ไป `/committee/:id/result`

#### `src/views/committee/EvaluateView.vue`

**ข้อมูลในหน้า**

- `assignment` เก็บข้อมูลของงานที่กำลังประเมิน
- `indicators` เก็บตัวชี้วัด คะแนนตนเอง หลักฐาน และคะแนนกรรมการ
- `scoresForm` เก็บคะแนนที่กรรมการกรอก โดยใช้ indicator id เป็น key
- `overallComment` เก็บความคิดเห็นสรุป
- `loading`, `saving`, `confirming`, `error` และ `saveMessage` ควบคุมข้อความและปุ่มตามสถานะการทำงาน

**การโหลดและคะแนน**

- `loadData()` เรียก `GET /committee/assignments/:id` โดย id มาจาก URL
- นำ assignment, indicators, ความคิดเห็น และคะแนนเดิมมาใส่ state
- หากมี `signature_path` จะแสดงรูปที่เคยบันทึกไว้; เปลี่ยน id แล้วจะโหลดข้อมูลของรายการใหม่
- `formatSelfScore()` แปลงคะแนนตนเองให้แสดงตามประเภท เช่น 1/0 เป็น “มี/ไม่มี”
- template สร้าง card หนึ่งใบต่อตัวชี้วัด และเลือกตัวเลือกคะแนนตาม `eval_type`
- เมื่อ assignment ยืนยันแล้ว ช่องคะแนนและความคิดเห็นจะถูก disable

**การแนบไฟล์ลายเซ็น**

- `signatureInput` อ้างถึงช่องเลือกไฟล์; ช่องรับไฟล์ภาพ PNG และ JPG
- `handleFileChange()` เก็บไฟล์ที่เลือกและสร้าง URL ชั่วคราวเพื่อแสดงภาพตัวอย่าง
- ถ้ามี `signature_path` จากการบันทึกร่าง จะแสดงภาพเดิม; เมื่อเลือกไฟล์ใหม่จะแสดงตัวอย่างไฟล์ใหม่แทน
- `getSignatureFormData()` ใส่ไฟล์ใหม่ลง `FormData`; ถ้าไม่มีไฟล์ใหม่แต่มีลายเซ็นเดิม จะอนุญาตให้ใช้ไฟล์เดิมต่อ
- ถ้ายืนยันโดยไม่มีไฟล์ใหม่และไม่มีลายเซ็นที่บันทึกไว้ ระบบจะแจ้งให้แนบไฟล์ก่อน

**การบันทึกและยืนยัน**

- `saveDraft()` แปลงคะแนนเป็น array แล้วส่งคะแนน ความคิดเห็น และลายเซ็น (ถ้ามี) ผ่าน `FormData` ไปยัง `PUT /committee/assignments/:id/scores`
- หลังบันทึกสำเร็จ จะปรับสถานะเป็น draft และแสดง path ของลายเซ็นที่ backend ส่งกลับ
- `confirmEvaluation()` ตรวจว่ามีลายเซ็น แล้วขอให้ผู้ใช้ยืนยันผ่านกล่อง confirm
- เมื่อยืนยัน จะบันทึกคะแนน/ความคิดเห็นล่าสุด แล้วส่งไฟล์ลายเซ็นไป `PUT /committee/assignments/:id/confirm`
- หลังสำเร็จเรียก `loadData()` ใหม่ เพื่อแสดงสถานะยืนยันและลายเซ็นจากข้อมูลที่บันทึกจริง
- `watch()` เฝ้าดู id ใน URL และโหลด assignment เมื่อเข้าหน้าหรือเปลี่ยนรายการ

#### `src/views/committee/ResultView.vue`

- `loadResult()` โหลดข้อมูลจาก `GET /committee/assignments/:id`
- เก็บ assignment, indicators และคะแนนรวมไว้ใน state
- `formatScore()` แปลงคะแนนเป็นข้อความที่อ่านง่ายตาม `eval_type`
- template แสดงผลแบบอ่านอย่างเดียว: ข้อมูล assignment, คะแนน, หลักฐาน ความคิดเห็น และลิงก์ลายเซ็นเมื่อมี `signature_path`
- `watch()` โหลดผลใหม่เมื่อ id ใน URL เปลี่ยน

### หน้าของ Evaluatee

#### `src/views/evaluatee/ProfileView.vue`

- เมื่อเปิดหน้า `onMounted()` เรียก `GET /auth/me` เพื่อโหลดข้อมูลบัญชี
- `form` เก็บชื่อ อีเมล โทรศัพท์ และตำแหน่ง
- `save()` ตรวจว่าชื่อไม่ว่างและอีเมลมีรูปแบบที่ต้องการ ก่อนส่ง `PUT /evaluatee/profile`
- เมื่อบันทึกสำเร็จเรียก `updateUser()` เพื่อให้ชื่อบนเมนูอัปเดตด้วย

#### `src/views/evaluatee/IndicatorsView.vue`

- `load(topicId)` เรียก `GET /evaluatee/indicators` เพื่อโหลดหัวข้อและตัวชี้วัด; หากมี topic id จะส่งเป็น query parameter
- `selectTopic()` เปลี่ยนหัวข้อและโหลดข้อมูลใหม่
- `percent` คำนวณความคืบหน้าจากจำนวนตัวชี้วัดที่มีคะแนนตนเอง
- `saveScore(item)` ตรวจว่ามีคะแนนแล้วส่ง `PUT /evaluatee/self-scores/:indicatorId`
- `forms[item.id]` เก็บข้อมูลหลักฐานที่กำลังเพิ่มของแต่ละตัวชี้วัด
- `pickFile()` เก็บไฟล์ที่ผู้ใช้เลือก
- `addEvidence(item)` ตรวจรายละเอียดและตรวจว่ามีไฟล์หรือ URL อย่างน้อยหนึ่งอย่าง จากนั้นส่งข้อมูลแบบ `FormData` ไป `POST /evaluatee/evidences`
- `removeEvidence(evidence)` ขอคำยืนยันก่อน `DELETE /evaluatee/evidences/:id`
- รายการหลักฐานแสดงปุ่มเปิดไฟล์/ลิงก์และปุ่มลบ
- ลิงก์ Export ส่ง topic id ไปหน้า Print เพื่อให้พิมพ์หัวข้อเดียวกัน

#### `src/views/evaluatee/CommentsView.vue`

- `loadComments()` เรียก `GET /evaluatee/comments`
- `commentsByTopic` รวมรายการความคิดเห็นที่มี `topic_id` เดียวกันเป็นกลุ่มหัวข้อ
- `selectedTopicId` เก็บหัวข้อที่เลือก; ตอนโหลดจะเลือกหัวข้อแรก หรือรักษาหัวข้อเดิมไว้ถ้ายังมีอยู่
- `selectedTopic` ค้นกลุ่มที่ตรงกับหัวข้อที่เลือก
- dropdown แสดงชื่อหัวข้อ ส่วนรายการด้านล่างแสดงชื่อกรรมการ บทบาท สถานะ และความคิดเห็นของหัวข้อนั้น

#### `src/views/evaluatee/PrintView.vue`

- อ่าน `topic_id` จาก query string ของ URL
- `onMounted()` เรียก `/auth/me` และ `/evaluatee/indicators` พร้อมกันด้วย `Promise.all()`
- template สร้างรายงานประเมินตนเองที่มีชื่อผู้ใช้ หัวข้อ ตัวชี้วัด คะแนน และหลักฐาน
- `printPage()` เรียก `window.print()`; ปุ่มกลับและปุ่มพิมพ์ถูกซ่อนด้วย `.no-print`

### ไฟล์ที่ไม่ใช่ source code ของหน้าจอ

#### `package.json`

- ระบุชื่อโปรเจกต์และชนิด module
- `dependencies` ระบุแพ็กเกจที่เว็บใช้ เช่น Vue, Vue Router, Axios และ Tailwind
- `devDependencies` ระบุเครื่องมือพัฒนา เช่น Vite และ Vue plugin
- scripts `dev`, `build`, `preview` เป็นคำสั่งที่เรียกผ่าน npm
- ไฟล์ JSON ไม่รองรับ comment จึงอธิบายผ่าน README แทน

#### `package-lock.json`

- บันทึกเวอร์ชัน dependencies ที่ติดตั้งจริงและความสัมพันธ์ระหว่างแพ็กเกจ
- ช่วยให้ติดตั้ง dependencies ได้ผลใกล้เคียงกันในแต่ละเครื่อง
- ปกติแก้ผ่าน npm ไม่ควรแก้เลขเวอร์ชันด้วยมือ

#### ไฟล์ใน `src/assets/` และ `public/`

- `src/assets/` ใช้กับไฟล์ที่ component import โดยตรง
- `public/` ใช้กับไฟล์ที่ต้องการให้เข้าถึงด้วย URL ตรง เช่น favicon
- SVG และ PNG เป็นไฟล์รูป ไม่ใช่ JavaScript จึงไม่มีฟังก์ชันให้ไล่อธิบาย

## ถ้าไม่มีไฟล์หรือโค้ดส่วนนี้จะเกิดอะไรขึ้น

ตารางนี้อธิบายผลกระทบเมื่อไฟล์หรือส่วนการทำงานสำคัญหายไป ไม่ได้หมายความว่าควรลบส่วนเหล่านั้น

### ผลกระทบของไฟล์หลัก

| ไฟล์/ส่วน | ถ้าไม่มีหรือทำงานไม่ได้ |
| --- | --- |
| `index.html` | Browser ไม่มีหน้า HTML และจุด `#app` ให้เปิดแอป |
| `src/main.js` | Vue ไม่เริ่มทำงาน, ไม่โหลด router และไม่มีหน้าใดถูก mount |
| `src/App.vue` | ไม่มีโครงหน้าหลัก เมนู หรือ `<RouterView />` สำหรับแสดงหน้า |
| `src/router/index.js` | URL ไม่ถูกจับคู่กับหน้า และไม่มีการตรวจนำทางตามสถานะล็อกอิน/role |
| `src/api.js` | หน้าที่ import `api`, `errorMessage` หรือ `fileUrl` จะโหลดไม่สำเร็จหรือเรียก backend ไม่ได้ |
| `src/auth.js` | Login เก็บ/อ่าน token ไม่ได้, API แนบ token ไม่ได้, logout และการเลือกหน้าแรกตาม role ใช้ไม่ได้ |
| `src/style.css` | หน้ายังอาจแสดงได้ แต่ไม่มี Tailwind และคลาสกลาง รูปแบบหน้า ปุ่ม ตาราง และการพิมพ์จะผิดไป |
| `vite.config.js` | Vite อาจแปลง Vue SFC หรือ Tailwind ไม่ได้ และคำสั่งพัฒนา/build อาจทำงานไม่สำเร็จ |
| `package.json` | npm ไม่ทราบ dependencies และ scripts ที่ใช้ติดตั้ง/รัน frontend |
| `package-lock.json` | ติดตั้ง dependencies ได้ แต่เวอร์ชันที่ได้อาจไม่ตรงกันระหว่างเครื่อง |
| ตัวแปร `VITE_API_URL` | URL backend จะกลายเป็น `undefined/api`; คำขอ API และ URL ไฟล์จึงผิดปลายทาง |

### ผลกระทบของหน้าต่าง ๆ

| หน้า | ถ้าไม่มีไฟล์หรือความสามารถนั้น |
| --- | --- |
| `LoginView.vue` | ผู้ใช้ไม่มีฟอร์มล็อกอินจากหน้าเว็บ และไม่สามารถเริ่ม session ผ่าน UI |
| `ChangePasswordView.vue` | ผู้ใช้ที่ถูกบังคับเปลี่ยนรหัสผ่านจะไม่มีฟอร์มทำขั้นตอนนี้ จึงอาจเข้าใช้งานต่อไม่ได้ |
| `admin/DashboardView.vue` | Admin ไม่มีหน้าสรุปจำนวนผู้ใช้ สถานะ และความคืบหน้าการประเมิน |
| `admin/UsersView.vue` | Admin เพิ่ม/แก้ไข/ลบผู้ใช้หรือรีเซ็ตรหัสผ่านจาก UI ไม่ได้ |
| `admin/TopicsView.vue` | Admin จัดการหัวข้อและช่วงเวลาเปิดประเมินจาก UI ไม่ได้ |
| `admin/IndicatorsView.vue` | Admin จัดการตัวชี้วัดของหัวข้อไม่ได้; หากไม่มี route ที่ชี้มายังไฟล์นี้ ลิงก์ “ตัวชี้วัด” จะเปิดหน้าไม่ได้ |
| `admin/AssignmentsView.vue` | Admin มอบหมายกรรมการหรือเปลี่ยนบทบาทงานไม่ได้ |
| `admin/ReportView.vue` | Admin ดูรายงานผลและสั่งพิมพ์รายงานจาก UI ไม่ได้ |
| `committee/ListView.vue` | กรรมการไม่มีหน้ารวมงานที่ได้รับมอบหมาย |
| `committee/EvaluateView.vue` | กรรมการกรอกคะแนน ความคิดเห็น บันทึกร่าง หรือส่งลายเซ็นจาก UI ไม่ได้ |
| `committee/ResultView.vue` | กรรมการไม่มีหน้าดูผลคะแนนและหลักฐานแบบอ่านอย่างเดียว |
| `evaluatee/ProfileView.vue` | ผู้รับการประเมินแก้ไขข้อมูลส่วนตัวจาก UI ไม่ได้ |
| `evaluatee/IndicatorsView.vue` | ผู้รับการประเมินดูตัวชี้วัด ให้คะแนนตนเอง และจัดการหลักฐานไม่ได้ |
| `evaluatee/CommentsView.vue` | ผู้รับการประเมินดูความคิดเห็นของกรรมการผ่านหน้านี้ไม่ได้ |
| `evaluatee/PrintView.vue` | ผู้รับการประเมินพิมพ์/บันทึกรายงานประเมินตนเองจาก UI ไม่ได้ |

ไฟล์หน้าเหล่านี้ถูกโหลดแบบ dynamic import จาก router: ถ้าไฟล์ที่ route อ้างถึงหาย เมื่อเปิด route นั้นการโหลด component จะผิดพลาด แต่หน้าอื่นที่ไม่ได้โหลดไฟล์ดังกล่าวอาจยังเปิดได้

### ผลกระทบของฟังก์ชันสำคัญ

#### การเริ่มแอปและการเปลี่ยนหน้า

- ถ้าเอา `.mount('#app')` ออก Vue จะไม่แสดง UI แม้สร้าง app แล้ว
- ถ้าเอา `.use(router)` ออก `<RouterView>` และลิงก์ router จะทำงานไม่ครบ หน้าไม่เปลี่ยนตาม URL
- ถ้าเอา `<RouterView />` ออกจาก `App.vue` เมนูอาจยังแสดง แต่เนื้อหาของหน้าที่เลือกจะไม่ปรากฏ
- ถ้าเอา route ของหน้าใดออก URL นั้นจะเข้า route ไม่ได้และถูกส่งไป fallback
- ถ้าเอา `beforeEach()` ออก การนำทางฝั่ง UI จะไม่บังคับ login, การเปลี่ยนรหัสผ่าน หรือ role ตามที่กำหนด แต่ backend ยังต้องตรวจสิทธิ์ของ API เอง
- ถ้าเอา `homePath()` ออก จุดที่ต้องเลือกหน้าแรกหลัง login, เปลี่ยนรหัส หรือเปิด `/` จะไม่มี URL ปลายทางตาม role

#### การล็อกอินและ session

- ถ้าเอาการตรวจช่องว่างใน `login()` ออก ผู้ใช้ส่งฟอร์มว่างไป backend ได้ และต้องพึ่ง backend ตอบ error กลับมา
- ถ้าเอา `saveLogin(token, user)` ออก การล็อกอินอาจตอบว่าสำเร็จ แต่ browser ไม่เก็บ token/user; เปิด route ที่ต้อง login หรือเรียก API ต่อจะไม่ผ่าน
- ถ้าเอา `getToken()` ออกจาก API request interceptor คำขอที่ต้องล็อกอินจะไม่มี `Authorization` และมักได้ `401`
- ถ้าเอา `logout()` ออกจาก `signOut()` ปุ่มออกจากระบบจะไม่ลบข้อมูลล็อกอิน ผู้ใช้ยังดูเหมือนเข้าสู่ระบบอยู่
- ถ้าเอา response interceptor กรณี `401` ออก session หมดอายุจะไม่พากลับหน้า login โดยอัตโนมัติ และแต่ละหน้าต้องจัดการเอง
- ถ้าเอา `updateUser()` หลังแก้โปรไฟล์/เปลี่ยนรหัสผ่านออก ข้อมูลที่แสดงจาก localStorage อาจเก่า เช่น ชื่อบนเมนูไม่เปลี่ยนจนกว่าจะโหลดข้อมูลใหม่

#### การอ่าน/บันทึกข้อมูลของแต่ละหน้า

- ถ้าเอาฟังก์ชัน `load()` หรือ `loadData()` ของหน้าออก หน้าไม่มีข้อมูลจาก backend มาแสดง; ตาราง/ตัวเลือก/รายละเอียดมักว่าง
- ถ้าเอาฟังก์ชัน `save()` ออก ปุ่มบันทึกยังอาจปรากฏ แต่ข้อมูลที่กรอกจะไม่ถูกส่งไป backend
- ถ้าเอาการตรวจฟอร์มออก ผู้ใช้อาจส่งข้อมูลไม่ครบหรือผิดรูปแบบ และต้องพึ่ง backend ปฏิเสธคำขอ
- ถ้าเอาการโหลดซ้ำหลังบันทึกออก backend อาจบันทึกแล้ว แต่หน้าอาจยังแสดงข้อมูลเดิมจนกว่าจะเปิดใหม่
- ถ้าเอาการจัดการ `error`/`errorMessage()` ออก ความผิดพลาดจะไม่มีข้อความที่เข้าใจง่ายให้ผู้ใช้เห็น
- ถ้าเอา `loading` ออก คำขอยังทำงานได้ แต่ผู้ใช้ไม่เห็นสถานะกำลังโหลดและอาจเข้าใจว่าหน้าค้าง
- ถ้าเอา `confirm()` ก่อนลบ/ยกเลิกออก รายการจะถูกลบทันทีที่กดปุ่มโดยไม่มีขั้นตรวจยืนยัน
- ถ้าเอา `fileUrl()` ออก ลิงก์หรือภาพไฟล์ที่ backend ส่งชื่อไฟล์มาให้จะประกอบ URL ไม่ได้

#### คะแนน หลักฐาน และลายเซ็น

- ถ้าเอา `formatScore()` ออก คะแนนยังมีอยู่ แต่ชนิด `yes_no` อาจแสดงเป็นตัวเลขแทนข้อความ “มี/ไม่มี”
- ถ้าเอาการตรวจคะแนนก่อนบันทึกออก ผู้ใช้อาจส่งคะแนนว่างหรือผิดเงื่อนไข และต้องพึ่ง backend ตรวจซ้ำ
- ถ้าเอา `addEvidence()` ออก ผู้ใช้เพิ่มหลักฐานจากหน้าไม่ได้; ถ้าเอา `removeEvidence()` ออกก็ลบหลักฐานจากหน้าไม่ได้
- ถ้าไม่สร้าง `FormData` สำหรับอัปโหลดไฟล์ browser จะส่งไฟล์ในรูปแบบที่ API upload คาดหวังไม่ได้
- ถ้าเอา `getSignatureFormData()` ออก หน้ากรรมการจะส่งภาพลายเซ็นที่แนบให้ backend ไม่ได้
- ถ้าเอา `saveDraft()` ออก คะแนน/ความคิดเห็น/ลายเซ็นจะไม่ถูกบันทึกเป็นร่างจากปุ่มนั้น
- ถ้าเอา `confirmEvaluation()` ออก กรรมการจะไม่มีขั้นตอนยืนยันผลจากหน้า
- ถ้าเอา `handleFileChange()` ออก การเลือกไฟล์จะไม่ถูกเก็บและไม่มีภาพตัวอย่าง; ผู้ใช้จึงส่งลายเซ็นใหม่ไม่ได้
- ถ้าเอาการโหลด `signature_path` กลับเข้า state ออก ลายเซ็นที่เคยบันทึกอาจไม่แสดงเมื่อเปิดงานอีกครั้ง

#### การแสดงผลและการพิมพ์

- ถ้าเอา `v-model` ออก ช่องกรอกจะไม่เชื่อมค่ากับ state ของ Vue และค่าที่ส่งบันทึกอาจไม่ตรงกับที่เห็น
- ถ้าเอา `v-if` ออก ข้อความ loading/error หรือส่วนที่ควรขึ้นเฉพาะบางสถานะอาจแสดงผิดเวลา
- ถ้าเอา `v-for` ออก รายการจาก array เช่น ผู้ใช้ หัวข้อ และตัวชี้วัดจะไม่ถูกสร้าง
- ถ้าเอา `:key` ออกจากรายการ `v-for` Vue อาจจับคู่ element ผิดเมื่อรายการเปลี่ยน ทำให้การอัปเดต UI ไม่น่าเชื่อถือ
- ถ้าเอา `@submit.prevent` ออก browser จะ submit แบบปกติและ reload หน้า ทำให้ flow ของ Vue/Axios ถูกขัดจังหวะ
- ถ้าเอา `window.print()` ออก ปุ่มพิมพ์จะไม่เปิดหน้าพิมพ์ของ browser
- ถ้าเอา `.no-print` และ CSS print ออก เมนูหรือปุ่มควบคุมอาจติดไปในกระดาษ/PDF

### ข้อสังเกตจาก route ปัจจุบัน

ใน `src/router/index.js` route `/admin` ตั้ง redirect เป็น `/admin/dashdoard` แต่ชื่อ route ที่ประกาศจริงคือ `/admin/dashboard` (สะกด `dashboard`) ดังนั้น `/admin/dashdoard` ไม่มี route ตรงและจะผ่าน route fallback กลับไป `/`; สำหรับ admin ปัจจุบัน `homePath('admin')` คืน `/admin/topics` จึงอาจไปถึงหน้าหัวข้อผ่านการ redirect หลายทอด แต่เป็นการตั้งค่าที่สะกดไม่ตรงและควรแก้ให้ใช้ URL ที่มีอยู่จริงเมื่อแก้โค้ด router

## สรุปการไหลของข้อมูลหนึ่งรายการ

ตัวอย่างการบันทึกคะแนนตนเอง:

1. ผู้ใช้เลือกคะแนนใน template; `v-model` เปลี่ยนค่า `item.self_score`
2. กดปุ่มบันทึกแล้ว `saveScore(item)` ตรวจค่า
3. `api.put()` ส่งข้อมูลพร้อม token จาก interceptor ไป backend
4. backend ตรวจสิทธิ์และบันทึกข้อมูลลงฐานข้อมูล
5. frontend แสดงข้อความสำเร็จและเรียก `load()` เพื่อดึงข้อมูลล่าสุด
6. Vue render template ใหม่จาก state ล่าสุด

การบันทึก/ยืนยันของกรรมการใช้รูปแบบเดียวกัน แต่คะแนนและความคิดเห็นเป็นของ assignment และลายเซ็นเป็นไฟล์ที่ส่งด้วย `FormData` ส่วนการยืนยันจะทำให้ assignment เป็น read-only ตามสถานะที่ backend ส่งกลับมา
