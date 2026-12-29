<script setup>
// หน้ารายงานประเมินตนเองสำหรับพิมพ์หรือบันทึกเป็น PDF
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import api, { errorMessage, fileUrl } from '../../api'

const route = useRoute()
const me = ref(null)
const topic = ref(null)
const items = ref([])
const error = ref('')

onMounted(async () => {
  error.value = ''
  try {
    // โหลดข้อมูลผู้ใช้และข้อมูลตัวชี้วัดพร้อมกัน เพราะไม่ต้องรอผลของกันและกัน
    const [userRes, dataRes] = await Promise.all([
      api.get('/auth/me'),
      api.get('/evaluatee/indicators', {
        params: route.query.topic_id ? { topic_id: route.query.topic_id } : {},
      }),
    ])
    me.value = userRes.data.data
    topic.value = dataRes.data.data.topic
    items.value = dataRes.data.data.indicators
  } catch (err) {
    error.value = errorMessage(err)
  }
})

function printPage() {
  window.print()
}
</script>

<template>
  <section class="max-w-6xl mx-auto p-6 bg-white">
    <div class="no-print mb-4 flex gap-2">
      <RouterLink :to="{ path: '/evaluatee', query: 
      { topic_id: route.query.topic_id } }" class="btn">← กลับ</RouterLink>
      <button class="btn" @click="printPage">พิมพ์ / บันทึก PDF</button>
    </div>
    <p v-if="error" class="error">{{ error }}</p>
    <template v-if="!error && topic && me">
      <h1 class="mb-4 text-center text-xl font-bold">แบบรายงานการประเมินตนเอง</h1>
      <p>หัวข้อ: {{ topic.title }}</p>
      <p>ผู้รับการประเมิน: {{ me.full_name }}</p>
      <p>ตำแหน่ง: {{ me.position || '-' }}</p>
      <table class="tbl mt-4 border-collapse">
        <thead>
          <tr><th>ตัวชี้วัด</th>
            <th>รายละเอียด</th>
            <th>น้ำหนัก</th>
            <th>คะแนนตนเอง</th>
            <th>หลักฐาน</th></tr>
        </thead>
        <tbody>
          <tr v-for="item in items" :key="item.id">
            <td class="border p-2">{{ item.name }}</td>
            <td class="border p-2">{{ item.detail }}</td>
            <td class="border p-2">{{ item.weight }}</td>
            <td class="border p-2">{{ item.self_score ?? '-' }}</td>
            <td class="border p-2">
              <ul>
                <li v-for="evidence in item.evidences || []" 
                :key="evidence.id">
                  {{ evidence.detail }}
                  <span v-if="evidence.file_path"> 
                    ({{ fileUrl(evidence.file_path) }})</span>
                  <span v-if="evidence.url"> ({{ evidence.url }})</span>
                </li>
              </ul>
              <span v-if="!item.evidences?.length">-</span>
            </td>
          </tr>
          <tr v-if="!items.length">
            <td colspan="5" class="border p-2 text-center">ไม่มีตัวชี้วัด</td>
          </tr>
        </tbody>
      </table>
      <p class="mt-12">ลงชื่อ ................................................ ผู้รับการประเมิน</p>
    </template>
  </section>
</template>
