<script setup>
// รายการงานของกรรมการ พร้อมลิงก์ไปหน้ากรอกคะแนนหรือดูผลการประเมิน
import { onMounted, ref } from 'vue'
import api, { errorMessage } from '../../api'

const rows = ref([])
const loading = ref(true)
const error = ref('')
const statusText = { pending: 'ยังไม่ประเมิน', draft: 'บันทึกร่าง', confirmed: 'ยืนยันแล้ว' }

async function loadAssignments() {
  error.value = ''
  try {
    const res = await api.get('/committee/assignments')
    rows.value = res.data.data
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    loading.value = false
  }
}

onMounted(loadAssignments)
</script>

<template>
  <section class="max-w-6xl mx-auto p-6">
    <h2 class="text-2xl font-bold text-blue-800 mb-4">รายการประเมินของฉัน</h2>
    <p v-if="loading" class="text-sm text-gray-500">กำลังโหลดรายการ...</p>
    <p v-else-if="error" class="error">{{ error }}</p>

    <div v-else class="card mt-4 overflow-x-auto">
      <table class="tbl">
        <thead>
          <tr>
            <th>หัวข้อ</th>
            <th>ผู้รับการประเมิน</th>
            <th>ตำแหน่ง</th>
            <th>สถานะ</th>
            <th>จัดการ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="assignment in rows" :key="assignment.id">
            <td>{{ assignment.topic_title }}</td>
            <td>{{ assignment.evaluatee_name }}</td>
            <td>{{ assignment.position || '-' }}</td>
            <td><span class="inline-block text-xs rounded-full px-2 py-0.5 bg-blue-100 text-blue-800">{{ statusText[assignment.status] || assignment.status }}</span></td>
            <td class="whitespace-nowrap">
              <RouterLink :to="`/committee/${assignment.id}`" class="btn-line border-green-600 text-green-600 hover:bg-green-50 mr-2">ประเมิน</RouterLink>
              <RouterLink :to="`/committee/${assignment.id}/result`" class="btn-line border-yellow-600 text-yellow-600 hover:bg-yellow-50">ดูผล</RouterLink>
            </td>
          </tr>
          <tr v-if="!rows.length">
            <td colspan="6" class="p-3 text-center text-gray-500">
              ไม่มีรายการประเมินที่ได้รับมอบหมาย
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
