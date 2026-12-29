<script setup>
// หน้าเปลี่ยนรหัสผ่าน: ตรวจรหัสใหม่และส่งคำขอเปลี่ยนรหัสไปยัง backend
import { ref } from 'vue'
import api, { errorMessage } from '../api'
import { useRouter } from 'vue-router'
import { getUser, updateUser, homePath } from '../auth'

const router = useRouter()
const form = ref({ old_password: '', new_password: '', confirm: '' })
const error = ref('')

async function save() {
  error.value = ''
  if (form.value.new_password.length < 6){
    error.value = 'รหัสผ่านใหม่ต้องยาวอย่างน้อย 6 ตัวอักษร'
    return
  }
  if (form.value.new_password !== form.value.confirm){
    error.value = 'ยืนยันรหัสผ่านไม่ตรงกัน'
    return
  }
  try{
    await api.put('/auth/change-password',{
      old_password: form.value.old_password,
      new_password: form.value.new_password,
    })
    const user = getUser()
    updateUser({ must_change_password: 0 })
    router.push(homePath(user?.role))
  }catch(err){
    error.value = errorMessage(err)
  }
}
</script>

<template>
  <section class="mx-auto p-6 max-w-md">
    <h1 class="text-2xl font-bold text-blue-800 mb-4">เปลี่ยนรหัสผ่าน</h1>
    <form class="card" @submit.prevent="save">
      <p class="mb-4 text-gray-600">เข้าใช้งานครั้งแรก กรุณาเปลี่ยนรหัสผ่านก่อน</p>
      <label for="old_password" class="block text-sm text-gray-600 mb-1">รหัสผ่านเดิม</label>
      <input id="old_password" v-model="form.old_password" 
      type="password" class="input mb-3" required 
      autocomplete="current-password" />

      <label for="new_password" class="block text-sm text-gray-600 mb-1">รหัสผ่านใหม่ (อย่างน้อย 6 ตัว)</label>
      <input id="new_password" v-model="form.new_password" 
      type="password" class="input mb-3" minlength="6" 
      required autocomplete="new-password" />

      <label for="confirm" class="block text-sm text-gray-600 mb-1">ยืนยันรหัสผ่านใหม่</label>
      <input id="confirm" v-model="form.confirm" type="password" 
      class="input mb-4" minlength="6" required 
      autocomplete="new-password" />
      <p v-if="error" class="error">{{ error }}</p>
      <button type="submit" class="btn">บันทึก</button>
    </form>
  </section>
</template>
