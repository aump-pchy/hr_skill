<script setup>
// Dashboard ของ admin: โหลดจำนวนผู้ใช้ สถานะการประเมิน และความคืบหน้าจาก backend
import { computed, onMounted, ref } from 'vue'
import api, { errorMessage } from '../../api'

const loading = ref(true)
const error = ref('')
const dashboard = ref({
  personnel_count: 0,
  committee_count: 0,
  topic_count: 0,
  assignment_count: 0,
  completed_count: 0,
  incomplete_count: 0,
  status_counts: { pending: 0, draft: 0, confirmed: 0 },
  score_summary: { average_percent: null, evaluated_assignments: 0 },
  evaluatee_status: {
    self_assessment_count: 0,
    committee_completed_count: 0,
    committee_pending_count: 0,
  },
  indicator_progress: []
})

const userStats = computed(() => [
  { label: 'กรรมการประเมิน', value: dashboard.value.committee_count, color: 'bg-blue-50' },
  { label: 'ผู้รับการประเมิน', value: dashboard.value.personnel_count, color: 'bg-violet-50' },
])

const assignmentStatuses = computed(() => [
  { label: 'มอบหมายแล้ว', value: dashboard.value.status_counts.pending, color: 'bg-orange-50' },
  { label: 'บันทึกร่าง', value: dashboard.value.status_counts.draft, color: 'bg-emerald-50' },
  { label: 'ยืนยันการประเมินแล้ว', value: dashboard.value.status_counts.confirmed, color: 'bg-violet-50' },
])

const evaluateeStatuses = computed(() => [
  {
    label: 'ประเมินตนเองครบแล้ว',
    detail: 'บันทึกครบทุกตัวชี้วัดในรอบที่เปิด',
    value: dashboard.value.evaluatee_status.self_assessment_count,
    color: 'bg-blue-50'
  },
  {
    label: 'กรรมการประเมินครบแล้ว',
    detail: 'เฉพาะผู้ที่มีงานมอบหมายและยืนยันครบทุกงาน',
    value: dashboard.value.evaluatee_status.committee_completed_count,
    color: 'bg-emerald-50'
  },
  {
    label: 'รอกรรมการประเมินให้ครบ',
    detail: 'มีงานที่ยังไม่ยืนยันอย่างน้อย 1 รายการ',
    value: dashboard.value.evaluatee_status.committee_pending_count,
    color: 'bg-rose-50'
  },
])

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await api.get('/dashboard')
    dashboard.value = res.data.data
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <section class="min-h-screen bg-gradient-to-br from-indigo-50 via-slate-50 to-violet-50 px-4 py-8 sm:px-6">
    <div class="mx-auto max-w-6xl">
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-3xl font-bold tracking-tight text-slate-700">Dashboard</h1>
        <p class="mt-1 text-sm text-slate-500">ภาพรวมข้อมูลการประเมินบุคลากรในระบบ</p>
      </div>
      <button type="button" class="btn-light" @click="load" :disabled="loading">
        {{ loading ? 'กำลังโหลด...' : 'รีเฟรชข้อมูล' }}
      </button>
    </div>

    <p v-if="error" class="error rounded-xl bg-red-50 p-3">{{ error }}</p>

    <div class="space-y-5">
      <section class="rounded-2xl border border-white bg-white/90 p-4 shadow-sm sm:p-5">
        <div class="mb-4 border-l-4 border-blue-500 pl-3">
          <h2 class="text-base font-bold text-slate-800 sm:text-lg">จำนวนผู้ใช้งานในระบบ</h2>
          <p class="mt-1 text-xs text-slate-500">นับบัญชีผู้ใช้ทั้งหมดแยกตามบทบาท ไม่ใช่จำนวนผู้ที่กำลังออนไลน์</p>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <article
            v-for="stat in userStats"
            :key="stat.label"
            class="rounded-xl p-4 sm:p-5"
            :class="stat.color"
          >
            <h3 class="text-sm font-medium text-slate-700">{{ stat.label }}</h3>
            <p class="mt-1 text-3xl font-bold text-slate-900">{{ stat.value }} <span class="text-sm font-normal text-slate-600">คน</span></p>
          </article>
        </div>
      </section>

      <section class="rounded-2xl border border-white bg-white/90 p-4 shadow-sm sm:p-5">
        <div class="mb-4 border-l-4 border-emerald-500 pl-3">
          <h2 class="text-base font-bold text-slate-800 sm:text-lg">สถานะการประเมินของกรรมการ</h2>
          <p class="mt-1 text-xs text-slate-500">นับเป็นรายการมอบหมายในทุกหัวข้อประเมิน</p>
        </div>
        <div class="grid gap-3 sm:grid-cols-3">
          <article
            v-for="status in assignmentStatuses"
            :key="status.label"
            class="rounded-xl p-4 sm:p-5"
            :class="status.color"
          >
            <h3 class="text-sm font-medium leading-snug text-slate-700">{{ status.label }}</h3>
            <p class="mt-1 text-3xl font-bold text-slate-900">
              {{ status.value }} <span class="text-sm font-normal text-slate-600">รายการ</span>
            </p>
          </article>
        </div>
      </section>

      <section class="rounded-2xl border border-white bg-white/90 p-4 shadow-sm sm:p-5">
        <div class="mb-4 border-l-4 border-violet-500 pl-3">
          <h2 class="text-base font-bold text-slate-800 sm:text-lg">สถานะผู้รับการประเมิน</h2>
        </div>
        <div class="grid gap-3 sm:grid-cols-3">
          <article
            v-for="status in evaluateeStatuses"
            :key="status.label"
            class="rounded-xl p-4"
            :class="status.color"
          >
            <h3 class="text-sm font-medium leading-snug text-slate-700">{{ status.label }}</h3>
            <p class="mt-1 text-3xl font-bold text-slate-900">{{ status.value }} <span class="text-sm font-normal text-slate-600">คน</span></p>
            <p class="mt-1 text-xs text-slate-500">{{ status.detail }}</p>
          </article>
        </div>
      </section>

      <section class="rounded-2xl border border-white bg-white/90 p-4 shadow-sm sm:p-5">
        <div class="mb-4 border-l-4 border-teal-600 pl-3">
          <h2 class="text-base font-bold text-slate-800 sm:text-lg">สถานะการบันทึกข้อมูลตามตัวชี้วัด</h2>
        </div>
        <div v-if="dashboard.indicator_progress.length" class="space-y-3">
          <div
            v-for="person in dashboard.indicator_progress"
            :key="person.id"
            class="grid grid-cols-[minmax(5rem,7rem)_1fr_auto] items-center gap-3"
          >
            <span class="truncate text-sm font-medium text-slate-700">{{ person.full_name }}</span>
            <div
              class="h-3 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              :aria-label="`ความคืบหน้าของ ${person.full_name}`"
              :aria-valuenow="person.percent"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div class="h-full rounded-full bg-emerald-500 transition-all" :style="{ width: `${person.percent}%` }"></div>
            </div>
            <span class="min-w-14 rounded-full bg-emerald-50 px-3 py-1 text-center text-xs font-semibold text-emerald-700">
              {{ person.percent }}%
            </span>
          </div>
        </div>
        <p v-else class="rounded-xl bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
          {{ loading ? 'กำลังโหลดข้อมูล...' : 'ยังไม่มีตัวชี้วัดในรอบประเมินปัจจุบัน' }}
        </p>
        <p v-if="dashboard.indicator_progress.length" class="mt-3 text-xs text-slate-500">
          เปอร์เซ็นต์คำนวณจากจำนวนตัวชี้วัดที่บันทึกแล้วเทียบกับตัวชี้วัดทั้งหมดในรอบที่เปิด
        </p>
      </section>
    </div>
    </div>
  </section>
</template>