<script setup>
// หน้าจัดการตัวชี้วัดของหัวข้อที่เลือกจาก URL
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import api, { errorMessage } from '../../api'

const route = useRoute()
const rows = ref([])
const topic = ref(null)
const error = ref('')
const message = ref('')
const editingId = ref(null)
const emptyForm = () => ({ name: '', detail: '', weight: 1, eval_type: 'scale_4', evidence_note: '' })
const form = ref(emptyForm())
let loadRequest = 0

async function load() {
  const requestId = ++loadRequest
  const topicId = route.params.id
  error.value = ''
  rows.value = []
  topic.value = null
  try {
    const [indicators, topics] = await Promise.all([
      api.get('/indicators', { params: { topic_id: topicId } }), 
      api.get('/topics'),
    ])
    // ไม่ใช้ผลตอบกลับเก่าหากผู้ใช้เปลี่ยนหัวข้อระหว่างที่คำขอยังทำงาน
    if (requestId !== loadRequest || String(topicId) !== 
    String(route.params.id)) return
    rows.value = indicators.data.data.filter((item) => 
    String(item.topic_id) === String(topicId))
    topic.value = topics.data.data.find((item) => String(item.id) === 
    String(topicId)) || null
  } catch (err) {
    if (requestId === loadRequest) error.value = errorMessage(err)
  }
}

function edit(indicator) {
  editingId.value = indicator.id
  form.value = { name: indicator.name, 
    detail: indicator.detail || '', 
    weight: indicator.weight,
    eval_type: indicator.eval_type, 
    evidence_note: indicator.evidence_note || '' }
}

function reset() { editingId.value = null; form.value = emptyForm() }

async function save() {
  error.value = ''
  message.value = ''
  if (!form.value.name.trim() || Number(form.value.weight) <= 0) {
    error.value = 'กรุณากรอกชื่อตัวชี้วัดและน้ำหนักที่มากกว่า 0'
    return
  }
  const payload = { ...form.value, topic_id: route.params.id, 
    weight: Number(form.value.weight) }
  try {
    const result = await (editingId.value
      ? api.put(`/indicators/${editingId.value}`, payload) : 
      api.post('/indicators', payload))
    message.value = result.data.message
    reset()
    await load()
  } catch (err) {
    error.value = errorMessage(err)
  }
}

async function remove(indicator) {
  if (!confirm(`ลบตัวชี้วัด "${indicator.name}" ใช่ไหม`)) return
  error.value = ''
  message.value = ''
  try {
    const result = await api.delete(`/indicators/${indicator.id}`)
    message.value = result.data.message
    await load()
  } catch (err) {
    error.value = errorMessage(err)
  }
}

watch(() => route.params.id, () => {
  editingId.value = null
  form.value = emptyForm()
  message.value = ''
  load()
}, { immediate: true })
</script>

<template>
  <section class="max-w-6xl mx-auto p-6 space-y-5">
    <header>
      <RouterLink to="/admin/topics" class="text-blue-600 hover:underline cursor-pointer inline-flex items-center gap-2 text-sm">← กลับไปหัวข้อ</RouterLink>
      <div class="mt-4">
        <p class="text-sm font-medium text-blue-600">จัดการข้อมูล</p>
        <h1 class="mt-1 text-3xl font-bold text-gray-900">ตัวชี้วัด</h1>
        <p v-if="topic" class="mt-1 text-gray-600">หัวข้อ: 
        <span class="font-medium text-gray-900">{{ topic.title }}</span></p>
      </div>
    </header>

    <p v-if="error" class="error rounded bg-red-50 p-3" role="alert">
      {{ error }}</p>
    <p v-if="message" class="text-green-700 mb-2 rounded bg-green-50 p-3" 
    role="status">{{ message }}</p>

    <form class="card space-y-5 p-6" @submit.prevent="save">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 class="text-lg font-semibold text-gray-900">
            {{ editingId ? 'แก้ไขตัวชี้วัด' : 'เพิ่มตัวชี้วัด' }}</h2>
          <p class="mt-1 text-sm text-gray-500">
            กรอกรายละเอียดและกำหนดรูปแบบการประเมิน</p>
        </div>
        <span class="inline-block text-xs rounded-full px-2 py-0.5 bg-blue-100 text-blue-800">{{ editingId ? 'กำลังแก้ไข' : 'รายการใหม่' }}</span>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label class="block text-sm text-gray-600 mb-1 sm:col-span-2">
          <span class="mb-1 block font-medium text-gray-700">ชื่อตัวชี้วัด</span>
          <input v-model.trim="form.name" class="input" required />
        </label>
        <label class="block text-sm text-gray-600 mb-1 sm:col-span-2">
          <span class="mb-1 block font-medium text-gray-700">รายละเอียด</span>
          <textarea v-model.trim="form.detail" class="input min-h-24"></textarea>
        </label>
        <label class="block text-sm text-gray-600 mb-1">
          <span class="mb-1 block font-medium text-gray-700">น้ำหนัก</span>
          <input v-model.number="form.weight" type="number" min="0.01" 
          step="0.01" class="input" required />
        </label>
        <label class="block text-sm text-gray-600 mb-1">
          <span class="mb-1 block font-medium text-gray-700">
            รูปแบบคะแนน</span>
          <select v-model="form.eval_type" class="input">
            <option value="scale_4">สเกล 1-4</option>
            <option value="yes_no">มี / ไม่มี</option>
          </select>
        </label>
        <label class="block text-sm text-gray-600 mb-1 sm:col-span-2">
          <span class="mb-1 block font-medium text-gray-700">
            หลักฐานที่ต้องการ</span>
          <input v-model.trim="form.evidence_note" class="input" />
        </label>
      </div>

      <p v-if="form.eval_type === 'scale_4'" class="rounded bg-blue-50 p-3 text-sm text-blue-800">
        ระดับคะแนน: 1 ต่ำกว่าที่คาดหวังมาก · 2 ต่ำกว่าที่คาดหวัง 
        · 3 ตามที่คาดหวัง · 4 สูงกว่าที่คาดหวัง
      </p>

      <div class="flex flex-wrap gap-2 border-t border-gray-100 pt-4">
        <button class="btn">{{ editingId ? 'บันทึกการแก้ไข' : 'เพิ่มตัวชี้วัด' }}</button>
        <button v-if="editingId" type="button" class="border border-blue-600 text-blue-600 rounded px-4 py-2 hover:bg-blue-50 cursor-pointer" 
        @click="reset">ยกเลิก</button>
      </div>
    </form>

    <section class="card overflow-hidden p-0">
      <div class="flex items-center justify-between gap-3 px-5 py-4">
        <div>
          <h2 class="text-lg font-semibold text-gray-900">รายการตัวชี้วัด</h2>
          <p class="text-sm text-gray-500">ตัวชี้วัดทั้งหมดในหัวข้อนี้</p>
        </div>
        <span class="inline-block text-xs rounded-full px-2 py-0.5 bg-blue-100 text-blue-800">{{ rows.length }} รายการ</span>
      </div>
      <div class="overflow-x-auto">
        <table class="tbl min-w-[720px] shadow-none">
          <thead>
            <tr>
              <th>ตัวชี้วัด</th>
              <th class="w-24">น้ำหนัก</th>
              <th class="w-32">รูปแบบคะแนน</th>
              <th>หลักฐาน</th>
              <th class="w-28">จัดการ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="indicator in rows" :key="indicator.id" 
            class="transition-colors hover:bg-blue-50/50">
              <td>
                <strong class="text-gray-900">{{ indicator.name }}</strong>
                <div class="mt-1 text-sm text-gray-500">
                  {{ indicator.detail || 'ไม่มีรายละเอียด' }}</div>
              </td>
              <td>{{ indicator.weight }}</td>
              <td><span class="inline-block text-xs rounded-full px-2 py-0.5 bg-blue-100 text-blue-800">
                {{ indicator.eval_type === 'yes_no' ? 'มี / ไม่มี' 
                : 'สเกล 1-4' }}</span></td>
              <td class="text-gray-600">
                {{ indicator.evidence_note || '—' }}</td>
              <td class="whitespace-nowrap">
                <button class="btn-line border-green-600 text-green-600 hover:bg-green-50 mr-2" @click="edit(indicator)">แก้ไข</button>
                <button class="btn-line border-red-600 text-red-600 hover:bg-red-50" @click="remove(indicator)">ลบ</button>
              </td>
            </tr>
            <tr v-if="!rows.length">
              <td colspan="5" class="p-8 text-center text-gray-500">ยังไม่มีตัวชี้วัดในหัวข้อนี้</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </section>
</template>
