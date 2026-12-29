<script setup>
// หน้าจัดการหัวข้อประเมิน: เพิ่ม แก้ไข ลบ และตรวจสอบช่วงวันเปิดประเมิน
import { onMounted, ref } from 'vue'
import api, { errorMessage } from '../../api'

const rows = ref([])
const error = ref('')
const message = ref('')
const editingId = ref(null)
const emptyForm = () => ({ title: '', description: '', start_date: '', end_date: '' })
const form = ref(emptyForm())

async function load() {
  error.value = ''
  try {
    const res = await api.get('/topics')
    rows.value = res.data.data
  } catch (err) {
    error.value = errorMessage(err)
  }
}

function edit(topic) {
  editingId.value = topic.id
  form.value = {
    title: topic.title,
    description: topic.description || '',
    start_date: String(topic.start_date).slice(0, 10),
    end_date: String(topic.end_date).slice(0, 10),
  }
}

function reset() {
  editingId.value = null
  form.value = emptyForm()
}

async function save() {
  error.value = ''
  message.value = ''
  if (!form.value.title || !form.value.start_date || !form.value.end_date) {
    error.value = 'กรุณากรอกชื่อหัวข้อ วันเริ่ม และวันสิ้นสุด'
    return
  }
  if (form.value.start_date > form.value.end_date) {
    error.value = 'วันเริ่มต้องไม่อยู่หลังวันสิ้นสุด'
    return
  }
  try {
    const result = editingId.value
      ? await api.put(`/topics/${editingId.value}`, form.value)
      : await api.post('/topics', form.value)
    message.value = result.data.message
    reset()
    await load()
  } catch (err) {
    error.value = errorMessage(err)
  }
}

async function remove(topic) {
  if (!confirm(`ลบหัวข้อ "${topic.title}" ใช่ไหม`)) return
  error.value = ''
  message.value = ''
  try {
    const result = await api.delete(`/topics/${topic.id}`)
    message.value = result.data.message
    await load()
  } catch (err) {
    error.value = errorMessage(err)
  }
}

onMounted(load)
</script>

<template>
  <section class="max-w-6xl mx-auto p-6">
    <h2 class="text-2xl font-bold text-blue-800 mb-4">หัวข้อการประเมิน</h2>
    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="message" class="text-green-700 mb-2">{{ message }}</p>

    <form class="card grid gap-3 sm:grid-cols-2" @submit.prevent="save">
      <label class="block text-sm text-gray-600 mb-1">ชื่อหัวข้อ
        <input v-model.trim="form.title" class="input" required />
      </label>
      <label class="block text-sm text-gray-600 mb-1">รายละเอียด
        <input v-model.trim="form.description" class="input" />
      </label>
      <label class="block text-sm text-gray-600 mb-1">วันเริ่ม
        <input v-model="form.start_date" type="date" class="input" 
        required />
      </label>
      <label class="block text-sm text-gray-600 mb-1">วันสิ้นสุด
        <input v-model="form.end_date" type="date" class="input" 
        required />
      </label>
      <div class="flex gap-2 sm:col-span-2">
        <button class="btn">{{ editingId ? 'บันทึกการแก้ไข' : 'เพิ่มหัวข้อ' }}</button>
        <button v-if="editingId" type="button" class="border border-blue-600 text-blue-600 rounded px-4 py-2 hover:bg-blue-50 cursor-pointer" 
        @click="reset">ยกเลิก</button>
      </div>
    </form>

    <div class="mt-4 overflow-x-auto">
      <table class="tbl">
        <thead><tr>
          <th>หัวข้อ</th>
          <th>ช่วงเวลา</th>
          <th>สถานะ</th>
          <th>จัดการ</th>
        </tr></thead>
        <tbody>
          <tr v-for="topic in rows" :key="topic.id">
            <td>{{ topic.title }}</td>
            <td>{{ String(topic.start_date).slice(0, 10) }} 
              ถึง {{ String(topic.end_date).slice(0, 10) }}</td>
            <td><span class="inline-block text-xs rounded-full px-2 py-0.5 bg-blue-100 text-blue-800">
              {{ topic.is_open ? 'เปิดอยู่' : 'ปิด' }}</span></td>
            <td class="whitespace-nowrap">
              <RouterLink :to="`/admin/topics/${topic.id}/indicators`" 
              class="btn-line border-yellow-600 text-yellow-600 hover:bg-yellow-50 mr-2">ตัวชี้วัด</RouterLink>
              <button class="btn-line border-green-600 text-green-600 hover:bg-green-50 mr-2" @click="edit(topic)">แก้ไข</button>
              <button class="btn-line border-red-600 text-red-600 hover:bg-red-50" @click="remove(topic)">ลบ</button>
            </td>
          </tr>
          <tr v-if="!rows.length"><td colspan="4" 
          class="p-3 text-center text-gray-500">ไม่พบข้อมูล</td></tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
