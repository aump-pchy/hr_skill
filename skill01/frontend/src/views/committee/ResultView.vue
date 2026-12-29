<script setup>
// หน้าดูผลของ assignment: แสดงคะแนน สรุปผล ความคิดเห็น หลักฐาน และลายเซ็น
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import api, { errorMessage, fileUrl } from '../../api'

const route = useRoute()
const assignment = ref(null)
const indicators = ref([])
const totalPercent = ref(null)
const error = ref('')
const loading = ref(true)

const statusText = {
  pending: 'ยังไม่ประเมิน',
  draft: 'บันทึกร่าง',
  confirmed: 'ยืนยันแล้ว',
}

function formatScore(score, evalType) {
  if (score === null || score === undefined) return '-'
  if (evalType === 'yes_no') return Number(score) === 1 ? 'มี' : 'ไม่มี'
  return score
}

async function loadResult() {
  loading.value = true
  error.value = ''
  try {
    const res = await api.get(`/committee/assignments/${route.params.id}`)
    assignment.value = res.data.data.assignment
    indicators.value = res.data.data.indicators
    totalPercent.value = res.data.data.total_percent
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    loading.value = false
  }
}

watch(() => route.params.id, loadResult, { immediate: true })
</script>

<template>
  <section class="max-w-6xl mx-auto p-6">
    <RouterLink to="/committee" class="text-blue-600 hover:underline cursor-pointer">← กลับไปยังรายการประเมิน</RouterLink>
    <h2 class="text-2xl font-bold text-blue-800 mb-4">ผลการประเมิน</h2>
    <p v-if="loading" class="text-gray-500">กำลังโหลดผลการประเมิน...</p>
    <p v-else-if="error" class="error">{{ error }}</p>

    <template v-else-if="assignment">
      <div class="card">
        <p><strong>หัวข้อ:</strong> {{ assignment.topic_title }}</p>
        <p><strong>ผู้รับการประเมิน:</strong> {{ assignment.evaluatee_name }}</p>
        <p><strong>สถานะ:</strong> {{ statusText[assignment.status] || assignment.status }}</p>
        <p><strong>บทบาทกรรมการ:</strong> {{ assignment.committee_role === 'chair' ? 'ประธาน' : 'กรรมการร่วม' }}</p>
        <p class="mt-2"><strong>คะแนนรวม:</strong> {{ totalPercent }}%</p>
        <p class="mt-2"><strong>ความคิดเห็น:</strong> {{ assignment.overall_comment || 'ไม่มีความคิดเห็น' }}</p>
        <p v-if="assignment.signature_path" class="mt-2">
          <a :href="fileUrl(assignment.signature_path)" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline cursor-pointer">
            เปิดลายเซ็น
          </a>
        </p>
      </div>

      <div class="mt-4 overflow-x-auto">
        <table class="tbl">
          <thead>
            <tr>
              <th>ตัวชี้วัด</th>
              <th>น้ำหนัก</th>
              <th>คะแนนตนเอง</th>
              <th>คะแนนกรรมการ</th>
              <th>คะแนนถ่วงน้ำหนัก</th>
              <th>หลักฐาน</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="indicator in indicators" :key="indicator.id">
              <td>
                <strong>{{ indicator.name }}</strong>
                <div class="text-sm text-gray-600">{{ indicator.detail }}</div>
              </td>
              <td>{{ indicator.weight }}</td>
              <td>{{ formatScore(indicator.self_score, indicator.eval_type) }}</td>
              <td>{{ formatScore(indicator.my_score, indicator.eval_type) }}</td>
              <td>{{ indicator.weighted_score ?? '-' }}</td>
              <td>
                <ul v-if="indicator.evidences?.length" class="list-disc pl-5">
                  <li v-for="evidence in indicator.evidences" :key="evidence.id">
                    {{ evidence.detail }}
                    <a
                      v-if="evidence.url"
                      :href="evidence.url"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="text-blue-600 hover:underline cursor-pointer ml-1"
                    >เปิดลิงก์</a>
                    <a
                      v-if="evidence.file_path"
                      :href="fileUrl(evidence.file_path)"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="text-blue-600 hover:underline cursor-pointer ml-1"
                    >เปิดไฟล์</a>
                  </li>
                </ul>
                <span v-else>-</span>
              </td>
            </tr>
            <tr v-if="!indicators.length">
              <td colspan="6" class="p-3 text-center text-gray-500">ไม่มีตัวชี้วัด</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>
