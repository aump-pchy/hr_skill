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
  <section class="page">
    <h2 class="title">รายการประเมินของฉัน</h2>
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
            <td><span class="badge">{{ statusText[assignment.status] || assignment.status }}</span></td>
            <td class="whitespace-nowrap">
              <RouterLink :to="`/committee/${assignment.id}`" class="link mr-3">ประเมิน</RouterLink>
              <RouterLink :to="`/committee/${assignment.id}/result`" class="link">ดูผล</RouterLink>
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
