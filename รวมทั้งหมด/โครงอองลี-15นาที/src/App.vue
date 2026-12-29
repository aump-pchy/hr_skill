<script setup>
// จัดการเมนูหลักตาม role และข้อมูลผู้ใช้ที่กำลังเข้าสู่ระบบ
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getUser, logout } from './auth';

const route = useRoute()
const router = useRouter()
const user = computed(() => (route.path, getUser()))

function signOut(){
  // ล้างข้อมูลล็อกอิน แล้วกลับไปหน้าเข้าสู่ระบบ
  logout()
  router.push('/login')
}
</script>

<template>
  <div class="min-h-screen">
    <nav v-if="user && route.path !=='/login'" class="bg-blue-700 
    text-white no-print">
      <div class="max-w-5xl mx-auto px-6 py-3 flex flex-wrap 
      items-center gap-4">
        <span class="font-bold">ระบบประเมินบุคลากร</span>
        <template v-if="user.role ==='admin'">
          <RouterLink to="/admin/dashboard">Dashboard</RouterLink>
          <RouterLink to="/admin/topics">หัวข้อ/ตัวชี้วัด</RouterLink>
          <RouterLink to="/admin/users">ผู้ใช้</RouterLink>
          <RouterLink to="/admin/assignments">มอบหมายกรรมการ</RouterLink>
          <RouterLink to="/admin/report">รายงาน</RouterLink>
        </template>
        <template v-if="user.role ==='committee'">
          <RouterLink to="/committee">รายชื่อที่ต้องประเมิน</RouterLink>
        </template>
        <template v-if="user.role ==='evaluatee'">
          <RouterLink to="/evaluatee">ตัวชี้วัดของฉัน</RouterLink>
          <RouterLink to="/evaluatee/comments">ความคิดเห็นของกรรมการ</RouterLink>
          <RouterLink to="/evaluatee/profile">ข้อมูลส่วนตัว</RouterLink>
        </template>
        <span class="ml-auto text-blue-100 text-sm">{{ user.full_name }}</span>
        <button @click="signOut" class="bg-white text-blue-700 rounded 
        px-3 py-1 text-sm">ออกจากระบบ</button>
      </div>
    </nav>
    <RouterView/>
  </div>
</template>
