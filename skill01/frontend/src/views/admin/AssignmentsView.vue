<script setup>
// หน้ามอบหมายกรรมการให้ผู้รับการประเมิน และจัดการบทบาท/รายการมอบหมายในแต่ละหัวข้อ
import { computed, onMounted, ref } from 'vue'
import api, { errorMessage } from '../../api'

const topics = ref([])
const activeTopicId = ref('')
const activeTopic = computed(() =>
  topics.value.find((topic) => String(topic.id) === 
  String(activeTopicId.value)) || null
)
const evaluatees = ref([])
const committees = ref([])
const rows = ref([])
const loading = ref(true)

const error = ref('')
const message = ref('')
const form = ref({ evaluatee_id: '', committee_id: '', committee_role: 'member' })
const statusText = { pending: 'ยังไม่ประเมิน', draft: 'บันทึกร่าง', confirmed: 'ยืนยันแล้ว' }

async function loadAssignments() {
  if (!activeTopic.value) {
    rows.value = []
    return
  }
  error.value = ''
  try {
    const res = await api.get('/assignments', 
    { params: { topic_id: activeTopic.value.id } })
    rows.value = res.data.data
  } catch (err) {
    error.value = errorMessage(err)
  }
}

async function load() {
  error.value = ''
  try {
    const [topicsRes, evaluateesRes, committeesRes] = await Promise.all([
      api.get('/topics'),
      api.get('/users', { params: { role: 'evaluatee' } }),
      api.get('/users', { params: { role: 'committee' } }),
    ])
    topics.value = topicsRes.data.data
      .filter((topic) => topic.is_open === true || 
      Number(topic.is_open) === 1)
      .sort((a, b) => Number(b.id) - Number(a.id))
    activeTopicId.value = topics.value[0] ? 
    String(topics.value[0].id) : ''
    evaluatees.value = evaluateesRes.data.data.filter((user) => 
    user.role === 'evaluatee')
    committees.value = committeesRes.data.data.filter((user) => 
    user.role === 'committee')
    await loadAssignments()
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    loading.value = false
  }
}

async function selectTopic(topicId) {
  activeTopicId.value = topicId
  form.value = { evaluatee_id: '', committee_id: '', 
  committee_role: 'member' }
  message.value = ''
  await loadAssignments()
}

async function createAssignment() {
  error.value = ''
  message.value = ''
  if (!activeTopic.value || !form.value.evaluatee_id || 
  !form.value.committee_id) {
    error.value = 'กรุณาเลือกผู้รับการประเมินและกรรมการ'
    return
  }
  const evaluateeId = Number(form.value.evaluatee_id)
  const committeeId = Number(form.value.committee_id)
  if (!Number.isInteger(evaluateeId) || evaluateeId < 1 || 
  !Number.isInteger(committeeId) || committeeId < 1) {
    error.value = 'ข้อมูลผู้รับการประเมินหรือกรรมการไม่ถูกต้อง'
    return
  }
  // ป้องกันมอบหมายกรรมการคนเดิมให้ผู้รับการประเมินคนเดิมซ้ำในหัวข้อที่เลือก
  if (rows.value.some((row) =>
    String(row.evaluatee_id) === String(evaluateeId) &&
    String(row.committee_id) === String(committeeId)
  )) {
    error.value = 'กรรมการคนนี้ได้รับมอบหมายให้ผู้รับการประเมินคนนี้แล้ว'
    return
  }
  try {
    const res = await api.post('/assignments', {
      topic_id: activeTopic.value.id,
      evaluatee_id: evaluateeId,
      committee_id: committeeId,
      committee_role: form.value.committee_role,
    })
    message.value = res.data.message
    form.value = { evaluatee_id: '', committee_id: '', 
    committee_role: 'member' }
    await loadAssignments()
  } catch (err) {
    error.value = errorMessage(err)
  }
}

async function changeRole(assignment, event) {
  error.value = ''
  message.value = ''
  try {
    const res = await api.put(`/assignments/${assignment.id}`, {
      committee_role: event.target.value,
    })
    message.value = res.data.message
    await loadAssignments()
  } catch (err) {
    error.value = errorMessage(err)
    await loadAssignments()
  }
}

async function remove(assignment) {
  if (!confirm(`ยกเลิกการมอบหมายให้ ${assignment.committee_name} ใช่ไหม`)) 
  return
  error.value = ''
  message.value = ''
  try {
    const res = await api.delete(`/assignments/${assignment.id}`)
    message.value = res.data.message
    await loadAssignments()
  } catch (err) {
    error.value = errorMessage(err)
  }
}

onMounted(load)
</script>

<template>
  <section class="max-w-6xl mx-auto p-6">
    <h2 class="text-2xl font-bold text-blue-800 mb-4">มอบหมายกรรมการ</h2>
    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="message" class="text-green-700 mb-2">{{ message }}</p>

    <p v-if="loading" class="text-sm text-gray-500">กำลังโหลดข้อมูล...</p>
    <div v-else-if="activeTopic" class="card mt-3">
      <p class="block text-sm text-gray-600 mb-1">หัวข้อที่เปิดให้มอบหมาย</p>
      <select :value="activeTopicId" class="input mt-1" 
      @change="selectTopic($event.target.value)">
        <option v-for="topic in topics" :key="topic.id" 
        :value="String(topic.id)">
          {{ topic.title }}
        </option>
      </select>
      <p class="text-sm text-gray-500">
        {{ String(activeTopic.start_date).slice(0, 10) }} ถึง 
        {{ String(activeTopic.end_date).slice(0, 10) }}
      </p>
    </div>
    <p v-else-if="!error" class="mt-3 text-sm text-gray-500">
      ไม่มีหัวข้อที่เปิดให้มอบหมายในขณะนี้
    </p>

    <form v-if="activeTopic" class="card mt-3 grid gap-3 sm:grid-cols-4" @submit.prevent="createAssignment">
      <label class="block text-sm text-gray-600 mb-1">ผู้รับการประเมิน
        <select v-model="form.evaluatee_id" class="input" required>
          <option value="">-- เลือก --</option>
          <option v-for="user in evaluatees" :key="user.id" 
          :value="user.id">{{ user.full_name }}</option>
        </select>
      </label>
      <label class="block text-sm text-gray-600 mb-1">กรรมการ
        <select v-model="form.committee_id" class="input" required>
          <option value="">-- เลือกกรรมการ --</option>
          <option v-for="committee in committees" :key="committee.id" 
          :value="committee.id">
            {{ committee.full_name }}
          </option>
        </select>
        <span v-if="!committees.length" class="text-xs text-gray-500">
          ไม่พบผู้ใช้ที่มีบทบาทกรรมการ
        </span>
      </label>
      <label class="block text-sm text-gray-600 mb-1">บทบาท
        <select v-model="form.committee_role" class="input">
          <option value="chair">ประธาน</option>
          <option value="member">กรรมการร่วม</option>
        </select>
      </label>
      <div class="flex items-end">
        <button class="btn" :disabled="!evaluatees.length || 
        !committees.length">มอบหมาย</button>
      </div>
    </form>

    <div v-if="activeTopic" class="mt-4 overflow-x-auto">
      <table class="tbl">
        <thead><tr>
          <th>ผู้รับการประเมิน</th>
          <th>กรรมการ</th>
          <th>บทบาท</th>
          <th>สถานะ</th>
          <th>จัดการ</th>
        </tr></thead>
        <tbody>
          <tr v-for="assignment in rows" :key="assignment.id">
            <td>{{ assignment.evaluatee_name }}</td>
            <td>{{ assignment.committee_name }}</td>
            <td>
              <select :value="assignment.committee_role" class="input" 
              @change="changeRole(assignment, $event)">
                <option value="chair">ประธาน</option>
                <option value="member">กรรมการร่วม</option>
              </select>
            </td>
            <td>{{ statusText[assignment.status] || assignment.status }}
            </td>
            <td><button class="btn-line border-red-600 text-red-600 hover:bg-red-50" @click="remove(assignment)">
              ยกเลิก</button></td>
          </tr>
          <tr v-if="!loading && !rows.length"><td colspan="5" class="p-3 text-center text-gray-500">ไม่พบข้อมูล</td></tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
