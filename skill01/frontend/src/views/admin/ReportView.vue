<script setup>
// หน้ารายงาน: เลือกหัวข้อและผู้รับการประเมิน แล้วแสดงคะแนนรวมกับคะแนนรายตัวชี้วัด
import { computed, onMounted, ref } from 'vue'
import api, { errorMessage } from '../../api'

const topics = ref([])
const evaluatees = ref([])
const topicId = ref('')
const evaluateeId = ref('')
const report = ref(null)
const loadingFilters = ref(true)
const loadingReport = ref(false)
const error = ref('')

const statusText = {
  unassigned: 'ยังไม่ได้มอบหมาย',
  pending: 'รอการประเมิน',
  in_progress: 'อยู่ระหว่างประเมิน',
  confirmed: 'ยืนยันผลแล้ว'
}

const statusClass = computed(() => {
  const status = report.value?.status
  if (status === 'confirmed') return 'bg-emerald-100 text-emerald-700'
  if (status === 'in_progress') return 'bg-amber-100 text-amber-700'
  if (status === 'pending') return 'bg-blue-100 text-blue-700'
  return 'bg-slate-100 text-slate-600'
})

function formatScore(score, evalType) {
  if (score === null || score === undefined) return '-'
  if (evalType === 'yes_no') return Number(score) === 1 ? 'มี' : 'ไม่มี'
  return String(score)
}

function committeeScore(indicatorId) {
  const scores = (report.value?.assignments || [])
    .flatMap((assignment) => assignment.indicators || [])
    .filter((indicator) => Number(indicator.indicator_id) === Number(indicatorId) &&
      indicator.score !== null && indicator.score !== undefined)
    .map((indicator) => Number(indicator.score))
  if (!scores.length) return null
  return Number((scores.reduce((total, score) => total + score, 0) / scores.length).toFixed(2))
}

async function loadFilters() {
  try {
    const [topicRes, evaluateeRes] = await Promise.all([
      api.get('/report/topics'),
      api.get('/report/evaluatees')
    ])
    topics.value = topicRes.data.data
    evaluatees.value = evaluateeRes.data.data
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    loadingFilters.value = false
  }
}

async function loadReport() {
  error.value = ''
  report.value = null
  if (!topicId.value || !evaluateeId.value) {
    error.value = 'กรุณาเลือกหัวข้อและผู้รับการประเมิน'
    return
  }
  loadingReport.value = true
  try {
    const res = await api.get('/report', {
      params: { topic_id: topicId.value, evaluatee_id: evaluateeId.value }
    })
    report.value = res.data.data
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    loadingReport.value = false
  }
}

function printReport() {
  window.print()
}

onMounted(loadFilters)
</script>

<template>
  <section class="max-w-6xl mx-auto p-6">
    <div class="mb-6 flex flex-wrap items-end justify-between gap-3 no-print">
      <div>
        <p class="text-sm font-medium text-blue-600">รายงานผลการประเมิน</p>
        <h2 class="mt-1 text-3xl font-bold text-slate-900">รายงาน (Report)</h2>
      </div>
      <button v-if="report" type="button" class="btn" @click="printReport">พิมพ์รายงาน</button>
    </div>

    <form class="card no-print grid gap-4 md:grid-cols-[1fr_1fr_auto]" @submit.prevent="loadReport">
      <label class="block text-sm text-gray-600 mb-1">หัวข้อการประเมิน
        <select v-model="topicId" class="input" :disabled="loadingFilters">
          <option value="">-- เลือกหัวข้อ --</option>
          <option v-for="topic in topics" :key="topic.id" :value="topic.id">{{ topic.title }}</option>
        </select>
      </label>
      <label class="block text-sm text-gray-600 mb-1">ผู้รับการประเมิน
        <select v-model="evaluateeId" class="input" :disabled="loadingFilters">
          <option value="">-- เลือกบุคลากร --</option>
          <option v-for="evaluatee in evaluatees" :key="evaluatee.id" :value="evaluatee.id">
            {{ evaluatee.full_name }}<template v-if="evaluatee.position"> - {{ evaluatee.position }}</template>
          </option>
        </select>
      </label>
      <div class="flex items-end">
        <button class="btn w-full md:w-auto" :disabled="loadingReport">
          {{ loadingReport ? 'กำลังสร้างรายงาน...' : 'แสดงรายงาน' }}
        </button>
      </div>
    </form>

    <p v-if="error" class="error">{{ error }}</p>

    <template v-if="report">
      <header class="mb-4 rounded-2xl border border-blue-100 bg-white p-5">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 class="text-xl font-bold text-slate-900">{{ report.topic.title }}</h3>
            <p class="mt-1 text-sm text-slate-600">
              {{ report.evaluatee.full_name }}
              <template v-if="report.evaluatee.position"> - {{ report.evaluatee.position }}</template>
            </p>
          </div>
          <span class="rounded-full px-3 py-1 text-sm font-semibold" :class="statusClass">
            {{ statusText[report.status] || report.status }}
          </span>
        </div>
        <p class="mt-4 border-t border-slate-100 pt-4 text-sm text-slate-500">
          คะแนนรวมเฉลี่ย
          <strong class="ml-2 text-2xl text-blue-700">
            {{ report.total_percent === null ? '-' : `${report.total_percent}%` }}
          </strong>
        </p>
      </header>

      <div class="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table class="w-full text-sm">
          <thead class="bg-blue-50 text-blue-900">
            <tr>
              <th class="p-3 text-left">ตัวชี้วัด</th>
              <th class="p-3 text-left">น้ำหนัก</th>
              <th class="p-3 text-left">คะแนนตนเอง</th>
              <th class="p-3 text-left">คะแนนกรรมการเฉลี่ย</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="indicator in report.indicators" :key="indicator.id" class="border-t border-slate-100">
              <td class="p-3 align-top">
                <strong>{{ indicator.name }}</strong>
                <div v-if="indicator.detail" class="mt-1 text-xs text-slate-500">{{ indicator.detail }}</div>
              </td>
              <td class="p-3">{{ indicator.weight }}</td>
              <td class="p-3">{{ formatScore(indicator.self_score, indicator.eval_type) }}</td>
              <td class="p-3">{{ formatScore(committeeScore(indicator.id), indicator.eval_type) }}</td>
            </tr>
            <tr v-if="!report.indicators.length">
              <td colspan="4" class="p-4 text-center text-slate-500">ไม่พบตัวชี้วัด</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </section>
</template>