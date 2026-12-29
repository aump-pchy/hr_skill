<script setup>
// หน้าจัดการบัญชี: เพิ่ม แก้ไข ลบ และรีเซ็ตรหัสผ่านผู้ใช้ตาม role ที่เลือก
import { onMounted, ref } from 'vue'
import api, { errorMessage } from '../../api'

const role = ref('evaluatee')
const rows = ref([])
const error = ref('')
const message = ref('')
const editingId = ref(null)
const form = ref(emptyForm())

function emptyForm() {
  return { username: '', full_name: '', email: '', phone: '', position: '' }
}

async function load() {
  error.value = ''
  try {
    const res = await api.get('/users', { params: { role: role.value } })
    rows.value = res.data.data
  } catch (err) {
    error.value = errorMessage(err)
  }
}

function edit(user) {
  editingId.value = user.id
  form.value = {
    username: user.username,
    full_name: user.full_name,
    email: user.email || '',
    phone: user.phone || '',
    position: user.position || '',
  }
}

function reset() {
  editingId.value = null
  form.value = emptyForm()
}

async function save() {
  error.value = ''
  message.value = ''
  try {
    const result = editingId.value
      ? await api.put(`/users/${editingId.value}`, { ...form.value, role: role.value })
      : await api.post('/users', { ...form.value, role: role.value })
    message.value = result.data.message
    reset()
    await load()
  } catch (err) {
    error.value = errorMessage(err)
  }
}

async function remove(user) {
  if (!confirm(`ลบผู้ใช้ "${user.full_name}" ใช่ไหม`)) return
  error.value = ''
  message.value = ''
  try {
    const result = await api.delete(`/users/${user.id}`)
    message.value = result.data.message
    await load()
  } catch (err) {
    error.value = errorMessage(err)
  }
}

async function resetPassword(user) {
  if (!confirm(`รีเซ็ตรหัสผ่านของ "${user.full_name}" ใช่ไหม`)) return
  error.value = ''
  message.value = ''
  try {
    const result = await api.put(`/users/${user.id}/reset-password`)
    message.value = result.data.message
  } catch (err) {
    error.value = errorMessage(err)
  }
}

onMounted(load)
</script>

<template>
  <section class="max-w-6xl mx-auto p-6">
    <h2 class="text-2xl font-bold text-blue-800 mb-4">จัดการผู้ใช้</h2>
    <div class="mb-4 flex gap-2">
      <button :class="role === 'evaluatee' ? 'btn' : 'border border-blue-600 text-blue-600 rounded px-4 py-2 hover:bg-blue-50 cursor-pointer'" 
      @click="role = 'evaluatee'; reset(); load()">ผู้รับการประเมิน</button>
      <button :class="role === 'committee' ? 'btn' : 'border border-blue-600 text-blue-600 rounded px-4 py-2 hover:bg-blue-50 cursor-pointer'" 
      @click="role = 'committee'; reset(); load()">กรรมการ</button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="message" class="text-green-700 mb-2">{{ message }}</p>

    <form class="card grid gap-3 sm:grid-cols-2" @submit.prevent="save">
      <label class="block text-sm text-gray-600 mb-1">ชื่อผู้ใช้
        <input v-model.trim="form.username" class="input" required 
        autocomplete="off" />
      </label>
      <label class="block text-sm text-gray-600 mb-1">ชื่อ-สกุล
        <input v-model.trim="form.full_name" class="input" required />
      </label>
      <label class="block text-sm text-gray-600 mb-1">อีเมล
        <input v-model.trim="form.email" type="email" class="input" />
      </label>
      <label class="block text-sm text-gray-600 mb-1">โทรศัพท์
        <input v-model.trim="form.phone" class="input" />
      </label>
      <label class="block text-sm text-gray-600 mb-1">ตำแหน่ง
        <input v-model.trim="form.position" class="input" />
      </label>
      <div class="flex items-end gap-2">
        <button class="btn">{{ editingId ? 'บันทึกการแก้ไข' : 'เพิ่มผู้ใช้' }}</button>
        <button v-if="editingId" type="button" class="border border-blue-600 text-blue-600 rounded px-4 py-2 hover:bg-blue-50 cursor-pointer" 
        @click="reset">ยกเลิก</button>
      </div>
      <p v-if="!editingId" class="text-sm text-gray-500 sm:col-span-2">
        รหัสผ่านเริ่มต้น: 1234 (ผู้ใช้จะต้องเปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบ)
      </p>
    </form>

    <div class="mt-4 overflow-x-auto">
      <table class="tbl">
        <thead>
          <tr><th>ชื่อผู้ใช้</th>
            <th>ชื่อ-สกุล</th>
            <th>ตำแหน่ง</th>
            <th>อีเมล</th>
            <th>จัดการ</th></tr>
        </thead>
        <tbody>
          <tr v-for="user in rows" :key="user.id">
            <td>{{ user.username }}</td>
            <td>{{ user.full_name }}</td>
            <td>{{ user.position }}</td>
            <td>{{ user.email }}</td>
            <td class="whitespace-nowrap">
              <button class="btn-line border-green-600 text-green-600 hover:bg-green-50 mr-2" @click="edit(user)">แก้ไข</button>
              <button class="btn-line border-yellow-600 text-yellow-600 hover:bg-yellow-50 mr-2" @click="resetPassword(user)">รีเซ็ตรหัส</button>
              <button class="btn-line border-red-600 text-red-600 hover:bg-red-50" @click="remove(user)">ลบ</button>
            </td>
          </tr>
          <tr v-if="!rows.length">
            <td colspan="5" class="p-3 text-center text-gray-500">
              ไม่พบข้อมูล</td></tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
