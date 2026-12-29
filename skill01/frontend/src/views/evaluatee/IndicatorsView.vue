<script setup>
// หน้าประเมินตนเอง: เลือกหัวข้อ ให้คะแนนตัวชี้วัด และจัดการหลักฐานประกอบ
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import api, { errorMessage, fileUrl } from '../../api'

const route = useRoute()
const topic = ref(null)
const topics = ref([])
const selectedTopicId = ref('')
const items = ref([])
const forms = ref({})
const error = ref('')
const message = ref('')

const percent = computed(() => {
  // คิดความคืบหน้าจากจำนวนตัวชี้วัดที่มีคะแนนตนเองเทียบกับทั้งหมด
  if (!items.value.length) return 0
  const done = items.value.filter((item) => item.self_score !== null && 
  item.self_score !== undefined).length
  return Math.round((done / items.value.length) * 100)
})

async function load(topicId = selectedTopicId.value || 
route.query.topic_id) {
  error.value = ''
  try {
    const res = await api.get('/evaluatee/indicators', {
      params: topicId ? { topic_id: topicId } : {},
    })
    topic.value = res.data.data.topic
    topics.value = res.data.data.topics 
    selectedTopicId.value = String(topic.value.id)
    items.value = res.data.data.indicators
    items.value.forEach((item, index) => {
      if (!item.eval_type) item.eval_type = index < 2 ? 'scale_4' : 'yes_no'
      if (!forms.value[item.id]) forms.value[item.id] = 
      { detail: '', url: '', file: null }
    })
  } catch (err) {
    error.value = errorMessage(err)
  }
}

function selectTopic(topicId) {
  selectedTopicId.value = topicId
  load(topicId)
}

async function saveScore(item) {
  error.value = ''
  message.value = ''
  if (item.self_score === null || item.self_score === undefined 
  || item.self_score === '') {
    error.value = 'กรุณาเลือกคะแนน'
    return
  }
  try {
    const res = await api.put(`/evaluatee/self-scores/${item.id}`, 
    { score: item.self_score })
    message.value = res.data.message
    await load()
  } catch (err) {
    error.value = errorMessage(err)
  }
}

function pickFile(item, event) {
  forms.value[item.id].file = event.target.files?.[0] || null
}

async function addEvidence(item) {
  error.value = ''
  message.value = ''
  const form = forms.value[item.id]
  if (!form.detail.trim()) {
    error.value = 'กรุณากรอกรายละเอียดผลงาน'
    return
  }
  if (!form.file && !form.url.trim()) {
    error.value = 'กรุณาแนบไฟล์หรือใส่ลิงก์อย่างใดอย่างหนึ่ง'
    return
  }
  const data = new FormData()
  data.append('indicator_id', item.id)
  data.append('detail', form.detail.trim())
  if (form.url.trim()) data.append('url', form.url.trim())
  if (form.file) data.append('file', form.file)
  try {
    const res = await api.post('/evaluatee/evidences', data)
    message.value = res.data.message
    forms.value[item.id] = { detail: '', url: '', file: null }
    await load()
  } catch (err) {
    error.value = errorMessage(err)
  }
}

async function removeEvidence(evidence) {
  if (!confirm('ลบหลักฐานรายการนี้ใช่ไหม')) return
  error.value = ''
  message.value = ''
  try {
    const res = await api.delete(`/evaluatee/evidences/${evidence.id}`)
    message.value = res.data.message
    await load()
  } catch (err) {
    error.value = errorMessage(err)
  }
}

onMounted(() => load(route.query.topic_id))
</script>

<template>
  <section class="max-w-6xl mx-auto p-6">
    <h2 class="text-2xl font-bold text-blue-800 mb-4">{{ topic?.title || 'ตัวชี้วัดของฉัน' }}</h2>
    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="message" class="text-green-700 mb-2">{{ message }}</p>
    <label v-if="topics.length > 1" class="block text-sm text-gray-600 mb-3">
      หัวข้อที่เปิดให้ประเมิน
      <select :value="selectedTopicId" class="input mt-1" 
      @change="selectTopic($event.target.value)">
        <option v-for="openTopic in topics" :key="openTopic.id" 
        :value="String(openTopic.id)">
          {{ openTopic.title }}
        </option>
      </select>
    </label>
    <div v-if="!error && topic" class="card flex flex-wrap items-center gap-4">
      ความคืบหน้าคะแนนตนเอง: {{ percent }}%
      <div class="h-3 min-w-32 flex-1 rounded bg-blue-100">
        <div class="h-3 rounded bg-blue-600" 
        :style="{ width: `${percent}%` }"></div>
      </div>
      <RouterLink
        :to="{ path: '/evaluatee/print', 
        query: { topic_id: selectedTopicId } }"
        class="btn whitespace-nowrap">Export PDF</RouterLink>
    </div>

    <article v-for="item in items" :key="item.id" class="card">
      <div class="flex justify-between gap-4">
        <h3 class="font-bold text-blue-800">{{ item.name }}</h3>
        <span class="whitespace-nowrap text-sm text-gray-500">
          น้ำหนัก {{ item.weight }}</span>
      </div>
      <p class="mt-1 text-sm text-gray-600">
        {{ item.detail }}<span v-if="item.evidence_note">
           · หลักฐาน: {{ item.evidence_note }}</span>
      </p>

      <p class="my-3 flex flex-wrap gap-x-2 text-sm">
        <span :class="(item.evidences || []).length ? 'text-green-700' : 'text-gray-400'">✓ มีรายละเอียด</span>
        <span>·</span>
        <span :class="(item.evidences || []).some((evidence) => evidence.file_path || evidence.url) ? 'text-green-700' : 'text-gray-400'">
          ✓ มีไฟล์/ลิงก์
        </span>
        <span>·</span>
        <span :class="item.self_score !== null && item.self_score !== undefined ? 'text-green-700' : 'text-gray-400'">
          ✓ มีคะแนนตนเอง
        </span>
      </p>

      <div class="mb-3 flex flex-wrap items-center gap-2">
        <label :for="`score-${item.id}`" class="text-sm">คะแนนตนเอง</label>
        <select
          v-if="item.eval_type === 'scale_4'"
          :id="`score-${item.id}`"
          v-model="item.self_score"
          class="input w-46">
          <option :value="null">-</option>
          <option :value="1">1 ต่ำกว่าที่คาดหวังมาก</option>
          <option :value="2">2 ต่ำกว่าที่คาดหวัง</option>
          <option :value="3">3 ตามที่คาดหวัง</option>
          <option :value="4">4 สูงกว่าที่คาดหวัง</option>
        </select>
        <select v-else :id="`score-${item.id}`" 
        v-model="item.self_score" class="input w-32">
          <option :value="null">-</option>
          <option :value="1">มี</option>
          <option :value="0">ไม่มี</option>
        </select>
        <button class="btn" @click="saveScore(item)">บันทึกคะแนน</button>
      </div>

      <ul class="mb-3 list-disc pl-6 text-sm">
        <li v-for="evidence in item.evidences || []" 
        :key="evidence.id">
          {{ evidence.detail }}
          <a v-if="evidence.file_path" :href="fileUrl(evidence.file_path)" 
          target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline cursor-pointer ml-2">เปิดไฟล์</a>
          <a v-if="evidence.url" :href="evidence.url" target="_blank" 
          rel="noopener noreferrer" class="text-blue-600 hover:underline cursor-pointer ml-2">เปิดลิงก์</a>
          <button class="btn-line border-red-600 text-red-600 hover:bg-red-50 ml-2" 
          @click="removeEvidence(evidence)">ลบ</button>
        </li>
      </ul>

      <div class="grid gap-2 rounded bg-blue-50 p-3 sm:grid-cols-4">
        <p class="text-sm text-gray-600 sm:col-span-4">แนบไฟล์หรือใส่ลิงก์อย่างใดอย่างหนึ่งก็ได้ (หรือใส่ทั้งสองอย่าง)</p>
        <input v-model.trim="forms[item.id].detail" 
        placeholder="รายละเอียดผลงาน" class="input sm:col-span-2" />
        <input v-model.trim="forms[item.id].url" type="url" 
        placeholder="ลิงก์หลักฐาน" class="input" />
        <label class="text-sm">
          ไฟล์หลักฐาน
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" 
          class="input mt-1 w-full" @change="pickFile(item, $event)" />
        </label>
        <div class="sm:col-span-4">
          <button class="btn" @click="addEvidence(item)">เพิ่มรายการ</button>
        </div>
      </div>
    </article>
    <p v-if="!error && topic && !items.length" class="text-gray-500">
      ยังไม่มีตัวชี้วัดในหัวข้อนี้</p>
  </section>
</template>