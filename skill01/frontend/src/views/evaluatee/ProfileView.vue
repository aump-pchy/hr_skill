<script setup>
// หน้าข้อมูลส่วนตัวของผู้รับการประเมิน: โหลดข้อมูล แก้ไข และบันทึกกลับไปยัง backend
import { ref, onMounted } from 'vue'
import api, { errorMessage } from '../../api'
import { updateUser } from '../../auth'

const form = ref({ full_name: '', email: '', phone: '', position: '' })
const error = ref('')
const message = ref('')

onMounted(async () => {
  try {
    const res = await api.get('/auth/me')
    form.value = res.data.data
  } catch (err) {
    error.value = errorMessage(err)
  }
})

async function save() {
  error.value = ''
  message.value = ''
  if (!form.value.full_name.trim()) {
    error.value = 'กรุณากรอกชื่อ-สกุล'
    return
  }
  if (!/^\S+@\S+\.\S+$/.test(form.value.email || '')) {
    error.value = 'รูปแบบอีเมลไม่ถูกต้อง'
    return
  }
  try {
    const res = await api.put('/evaluatee/profile', form.value)
    updateUser({ full_name: form.value.full_name })
    message.value = res.data.message
  } catch (err) {
    error.value = errorMessage(err)
  }
}

</script>

<template>
  <section class="max-w-6xl mx-auto p-6">
    <h2 class="text-2xl font-bold text-blue-800 mb-4">ข้อมูลส่วนตัว</h2>
    <form @submit.prevent="save" class="card grid max-w-2xl gap-4 sm:grid-cols-2">
      <label class="block text-sm text-gray-600 mb-1">ชื่อ-สกุล
        <input v-model.trim="form.full_name" class="input" required />
      </label>
      <label class="block text-sm text-gray-600 mb-1">อีเมล
        <input v-model.trim="form.email" type="email" class="input" 
        required />
      </label>
      <label class="block text-sm text-gray-600 mb-1">โทรศัพท์
        <input v-model.trim="form.phone" class="input" />
      </label>
      <label class="block text-sm text-gray-600 mb-1">ตำแหน่ง
        <input v-model.trim="form.position" class="input" />
      </label>
      <p v-if="error" class="error sm:col-span-2">{{ error }}</p>
      <p v-if="message" class="text-green-700 mb-2 sm:col-span-2">{{ message }}</p>
      <div class="sm:col-span-2">
        <button type="submit" class="btn">บันทึก</button>
      </div>
    </form>
  </section>
</template>
