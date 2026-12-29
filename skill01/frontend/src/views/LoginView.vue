<script setup>
// หน้าเข้าสู่ระบบ: ตรวจข้อมูลที่กรอก ส่งไป backend และพาไปหน้าตาม role เมื่อสำเร็จ
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import api, { errorMessage } from '../api'
import { saveLogin, homePath } from '../auth'

const router = useRouter()
const username = ref('')
const password = ref('')
const error = ref('')

async function login() {
error.value = ''
if (!username.value || !password.value){
  error.value = 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน'
  return
}
  try{
    const res = await api.post('/auth/login', { username: username.value, password: password.value})
    const { token, user } = res.data.data
    saveLogin(token, user)
    router.push(user.must_change_password ? '/change-password' : homePath(user.role))
  }catch(err){
    error.value = errorMessage(err)
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-blue-600 p-6">
    <form @submit.prevent="login" class="bg-white rounded-xl shadow-lg p-8 w-full max-w-sm">
      <h1 class="text-2xl font-bold text-blue-800 mb-1">ระบบประเมินบุคลากร</h1>
      <p class="text-gray-500 mb-6">เข้าสู่ระบบเพื่อใช้งาน</p>
      <label class="block text-sm text-gray-600 mb-1">ชื่อผู้ใช้</label>
      <input v-model.trim="username" class="input mb-3" 
      autocomplete="username" required />
      <label class="block text-sm text-gray-600 mb-1">รหัสผ่าน</label>
      <input v-model="password" type="password" class="input mb-4" 
      autocomplete="current-password" required />
      <p v-if="error" class="error">{{ error }}</p>
      <button class="btn w-full">เข้าสู่ระบบ</button>
    </form>
  </div>
</template>

