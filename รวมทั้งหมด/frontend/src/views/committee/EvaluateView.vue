<script setup>
// หน้ากรอกคะแนนและความคิดเห็นของกรรมการ พร้อมบันทึกร่างหรือยืนยันผลด้วยลายเซ็น
import { ref, watch, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import api, { errorMessage, fileUrl } from '../../api'

const route = useRoute()
const assignment = ref(null)
const indicators = ref([])
const scoresForm = ref({})
const overallComment = ref('')
const loading = ref(true)
const saving = ref(false)
const error = ref('')
const saveMessage = ref('')
const confirming = ref(false)

// ส่วนจัดการลายเซ็น
const signMode = ref('draw') // 'draw' = วาดลายเซ็น, 'upload' = อัปโหลดไฟล์รูป
const signatureCanvas = ref(null)
const signatureInput = ref(null)
const signatureFile = ref(null)
const signaturePreview = ref('')
const hasDrawn = ref(false)
let ctx = null
let isDrawing = false

const statusText = {
  pending: 'ยังไม่ประเมิน',
  draft: 'บันทึกร่าง',
  confirmed: 'ยืนยันแล้ว',
}

function formatSelfScore(score, evalType) {
  if (score === null || score === undefined) return '-'
  if (evalType === 'yes_no') return Number(score) === 1 ? 'มี' : 'ไม่มี'
  return score
}

function initCanvas() {
  const canvas = signatureCanvas.value
  if (!canvas) return
  ctx = canvas.getContext('2d')
  canvas.width = canvas.offsetWidth
  canvas.height = canvas.offsetHeight
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = 2.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  hasDrawn.value = false
}

function startDrawing(e) {
  if (!ctx || assignment.value?.status === 'confirmed') return
  isDrawing = true
  hasDrawn.value = true
  ctx.beginPath()
  ctx.moveTo(e.offsetX, e.offsetY)
}

function draw(e) {
  if (!isDrawing || !ctx) return
  ctx.lineTo(e.offsetX, e.offsetY)
  ctx.stroke()
}

function startDrawingTouch(e) {
  if (!ctx || assignment.value?.status === 'confirmed') return
  isDrawing = true
  hasDrawn.value = true
  ctx.beginPath()
  const rect = signatureCanvas.value.getBoundingClientRect()
  const touch = e.touches[0]
  ctx.moveTo(touch.clientX - rect.left, touch.clientY - rect.top)
  e.preventDefault()
}

function drawTouch(e) {
  if (!isDrawing || !ctx) return
  const rect = signatureCanvas.value.getBoundingClientRect()
  const touch = e.touches[0]
  ctx.lineTo(touch.clientX - rect.left, touch.clientY - rect.top)
  ctx.stroke()
  e.preventDefault()
}

function stopDrawing() {
  isDrawing = false
}

function clearCanvas() {
  if (!ctx || !signatureCanvas.value) return
  ctx.clearRect(0, 0, signatureCanvas.value.width, signatureCanvas.value.height)
  hasDrawn.value = false
}

function handleFileChange(e) {
  const file = e.target.files[0]
  if (signaturePreview.value.startsWith('blob:')) URL.revokeObjectURL(signaturePreview.value)
  if (!file) {
    signatureFile.value = null
    signaturePreview.value = assignment.value?.signature_path
      ? fileUrl(assignment.value.signature_path)
      : ''
    return
  }
  signatureFile.value = file
  signaturePreview.value = URL.createObjectURL(file)
}

watch(signMode, async (mode) => {
  if (mode === 'draw' && assignment.value?.status !== 'confirmed') {
    await nextTick()
    initCanvas()
  }
})

async function loadData() {
  loading.value = true
  error.value = ''
  try {
    const res = await api.get(`/committee/assignments/${route.params.id}`)
    const data = res.data.data
    assignment.value = data.assignment
    indicators.value = data.indicators
    overallComment.value = data.assignment.overall_comment || ''
    if (signaturePreview.value.startsWith('blob:')) URL.revokeObjectURL(signaturePreview.value)
    signatureFile.value = null
    signaturePreview.value = data.assignment.signature_path
      ? fileUrl(data.assignment.signature_path)
      : ''
    hasDrawn.value = false

    const formMap = {}
    for (const ind of data.indicators) {
      formMap[ind.id] = ind.my_score !== null && ind.my_score !== undefined ? ind.my_score : ''
    }
    scoresForm.value = formMap

    if (data.assignment.status !== 'confirmed') {
      await nextTick()
      initCanvas()
    }
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    loading.value = false
  }
}

async function saveDraft() {
  saving.value = true
  saveMessage.value = ''
  error.value = ''
  try {
    const scoresPayload = Object.entries(scoresForm.value).map(([indicatorId, score]) => ({
      indicator_id: Number(indicatorId),
      score: score === '' ? null : Number(score),
    }))

    // ส่งคะแนน ความคิดเห็น และลายเซ็นที่มีไปพร้อมกัน เพื่อให้กลับมาเปิดร่างภายหลังได้
    const formData = await getSignatureFormData(false)
    formData.append('scores', JSON.stringify(scoresPayload))
    formData.append('overall_comment', overallComment.value)

    const res = await api.put(`/committee/assignments/${route.params.id}/scores`, formData)

    assignment.value.status = 'draft'
    const signaturePath = res.data.data?.signature_path || ''
    assignment.value.signature_path = signaturePath || null
    if (signaturePreview.value.startsWith('blob:')) URL.revokeObjectURL(signaturePreview.value)
    signaturePreview.value = signaturePath ? fileUrl(signaturePath) : ''
    signatureFile.value = null
    if (signatureInput.value) signatureInput.value.value = ''
    if (signMode.value === 'draw' && hasDrawn.value) clearCanvas()
    saveMessage.value = res.data.message || 'บันทึกร่างสำเร็จ'
  } catch (err) {
    error.value = typeof err === 'string' ? err : errorMessage(err)
  } finally {
    saving.value = false
  }
}

// แปลงลายเซ็น (จาก Canvas หรือจากไฟล์ที่อัปโหลด) เป็น FormData
function getSignatureFormData(requireSignature = true) {
  return new Promise((resolve, reject) => {
    const formData = new FormData()

    if (signMode.value === 'upload') {
      if (!signatureFile.value) {
        if (!requireSignature || assignment.value?.signature_path) return resolve(formData)
        return reject('กรุณาเลือกไฟล์รูปภาพลายเซ็นก่อนยืนยัน')
      }
      formData.append('signature', signatureFile.value)
      return resolve(formData)
    }

    if (!hasDrawn.value || !signatureCanvas.value) {
      if (!requireSignature || assignment.value?.signature_path) return resolve(formData)
      return reject('กรุณาลงลายมือชื่อในช่องก่อนยืนยัน')
    }
    signatureCanvas.value.toBlob((blob) => {
      if (!blob) return reject('ไม่สามารถสร้างไฟล์ลายเซ็นได้')
      formData.append('signature', blob, 'signature.png')
      resolve(formData)
    }, 'image/png')
  })
}

async function confirmEvaluation() {
  error.value = ''
  saveMessage.value = ''

  let formData
  try {
    formData = await getSignatureFormData()
  } catch (msg) {
    error.value = msg
    return
  }

  if (!confirm('ยืนยันผลประเมินและลงนามใช่หรือไม่? (เมื่อยืนยันแล้วจะไม่สามารถแก้ไขได้)')) return

  confirming.value = true
  try {
    // บันทึกคะแนนและความคิดเห็นล่าสุดก่อนส่งคำขอยืนยันผล
    const scoresPayload = Object.entries(scoresForm.value).map(([indicatorId, score]) => ({
      indicator_id: Number(indicatorId),
      score: score === '' ? null : Number(score),
    }))
    await api.put(`/committee/assignments/${route.params.id}/scores`, {
      scores: scoresPayload,
      overall_comment: overallComment.value,
    })

    // 2. ยิงเส้นยืนยันผลประเมินพร้อมส่งไฟล์ลายเซ็น (C8)
    const res = await api.put(`/committee/assignments/${route.params.id}/confirm`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })

    saveMessage.value = res.data.message || 'ยืนยันผลประเมินและลงนามสำเร็จ'
    await loadData() // โหลดข้อมูลใหม่เพื่อดึง signature_path มาโชว์
  } catch (err) {
    error.value = errorMessage(err)
  } finally {
    confirming.value = false
  }
}

watch(() => route.params.id, loadData, { immediate: true })
</script>

<template>
  <section class="page">
    <RouterLink to="/committee" class="link">← กลับไปยังรายการประเมิน</RouterLink>
    <p v-if="loading" class="text-sm text-gray-500 mt-2">กำลังโหลดข้อมูลการประเมิน...</p>
    <p v-else-if="error && !assignment" class="error mt-2">{{ error }}</p>

    <template v-else-if="assignment">
      <div class="flex items-center gap-3 mt-2 mb-1">
        <h2 class="title !m-0">ประเมิน: {{ assignment.evaluatee_name }}</h2>
        <span class="badge">{{ statusText[assignment.status] || assignment.status }}</span>
      </div>
      <p class="text-sm text-gray-600 mb-4">
        หัวข้อ: {{ assignment.topic_title }} ·
        {{ assignment.committee_role === 'chair' ? 'ประธาน' : 'กรรมการร่วม' }}
      </p>

      <div class="space-y-4">
        <div v-for="ind in indicators" :key="ind.id" class="card">
          <div class="flex justify-between items-start gap-4">
            <div>
              <h3 class="font-semibold text-base">{{ ind.name }}</h3>
              <p class="text-sm text-gray-600 mt-1">{{ ind.detail || 'ไม่มีคำอธิบายเพิ่มเติม' }}</p>
            </div>
            <span class="text-sm text-gray-500 whitespace-nowrap">น้ำหนัก {{ ind.weight }}</span>
          </div>

          <p class="text-sm mt-3 mb-2">
            คะแนนประเมินตนเอง:
            <strong>{{ formatSelfScore(ind.self_score, ind.eval_type) }}</strong>
          </p>

          <ul class="list-disc pl-5 text-sm space-y-1 mb-4 text-gray-700">
            <li v-if="!ind.evidences || ind.evidences.length === 0" class="text-gray-400">
              ไม่มีหลักฐาน
            </li>
            <li v-for="ev in ind.evidences" :key="ev.id">
              {{ ev.detail }}
              <a v-if="ev.url" :href="ev.url" target="_blank" rel="noopener noreferrer" class="link ml-1">
                เปิดลิงก์
              </a>
              <a
                v-else-if="ev.file_path"
                :href="fileUrl(ev.file_path)"
                target="_blank"
                rel="noopener noreferrer"
                class="link ml-1"
              >
                เปิดไฟล์
              </a>
            </li>
          </ul>

          <div class="flex items-center gap-3">
            <label class="text-sm font-medium">คะแนนที่ให้:</label>
            <select
              v-model="scoresForm[ind.id]"
              :disabled="assignment.status === 'confirmed'"
              class="border rounded px-3 py-1.5 text-sm min-w-[100px] disabled:bg-gray-100"
            >
              <option value="">-</option>
              <template v-if="ind.eval_type === 'scale_4'">
                <option :value="1">1 ต่ำกว่าที่คาดหวังมาก</option>
                <option :value="2">2 ต่ำกว่าที่คาดหวัง</option>
                <option :value="3">3 ตามที่คาดหวัง</option>
                <option :value="4">4 สูงกว่าที่คาดหวัง</option>
              </template>
              <template v-else>
                <option :value="1">มี (1)</option>
                <option :value="0">ไม่มี (0)</option>
              </template>
            </select>
          </div>
        </div>
      </div>

      <!-- ส่วนสรุปความเห็นและลงนาม -->
      <div class="card mt-4">
        <label for="comment" class="block text-sm font-medium mb-2">ความคิดเห็นสรุป</label>
        <textarea
          id="comment"
          v-model="overallComment"
          rows="4"
          placeholder="กรอกความคิดเห็นเพิ่มเติม..."
          :disabled="assignment.status === 'confirmed'"
          class="w-full border rounded p-2.5 text-sm disabled:bg-gray-100"
        ></textarea>

        <!-- กรณียืนยันแล้ว: แสดงรูปลายเซ็นที่บันทึกไว้ -->
        <div v-if="assignment.status === 'confirmed'" class="mt-4 pt-4 border-t">
          <p class="text-sm font-medium text-gray-700 mb-2">ลายมือชื่อผู้ประเมิน:</p>
          <img
            v-if="assignment.signature_path"
            :src="fileUrl(assignment.signature_path)"
            alt="ลายเซ็นผู้ประเมิน"
            class="border rounded bg-white max-h-32 p-2"
          />
          <p v-else class="text-sm text-gray-400">ไม่มีข้อมูลลายเซ็น</p>
        </div>

        <!-- กรณียังไม่ยืนยัน: ให้เลือกวาดลายเซ็น หรือ อัปโหลดรูปภาพลายเซ็น -->
        <div v-else class="mt-4 pt-4 border-t">
          <div class="flex items-center justify-between mb-2">
            <label class="block text-sm font-medium">ลงนามการประเมิน (บังคับก่อนยืนยัน)</label>
            <div class="flex gap-2 text-xs">
              <button
                type="button"
                @click="signMode = 'draw'"
                :class="signMode === 'draw' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'"
                class="px-2.5 py-1 rounded"
              >
                วาดลายเซ็น
              </button>
              <button
                type="button"
                @click="signMode = 'upload'"
                :class="signMode === 'upload' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'"
                class="px-2.5 py-1 rounded"
              >
                แนบไฟล์ลายเซ็น
              </button>
            </div>
          </div>

          <!-- โหมด 1: วาดลายเซ็น -->
          <div v-if="signMode === 'draw'">
            <div v-if="assignment.signature_path && !hasDrawn" class="mb-3">
              <p class="text-sm text-gray-600 mb-1">ลายเซ็นที่บันทึกไว้:</p>
              <img
                :src="fileUrl(assignment.signature_path)"
                alt="ลายเซ็นที่บันทึกไว้"
                class="border rounded bg-white max-h-32 p-2"
              />
            </div>
            <div class="border rounded bg-white overflow-hidden" style="max-width: 400px; height: 140px;">
              <canvas
                ref="signatureCanvas"
                @mousedown="startDrawing"
                @mousemove="draw"
                @mouseup="stopDrawing"
                @mouseleave="stopDrawing"
                @touchstart="startDrawingTouch"
                @touchmove="drawTouch"
                @touchend="stopDrawing"
                class="w-full h-full cursor-crosshair"
              ></canvas>
            </div>
            <button
              type="button"
              @click="clearCanvas"
              class="mt-2 text-xs text-gray-600 underline hover:text-gray-900"
            >
              ล้างลายเซ็น
            </button>
          </div>

          <!-- โหมด 2: อัปโหลดไฟล์รูปภาพลายเซ็น -->
          <div v-else class="space-y-2">
            <input
              ref="signatureInput"
              type="file"
              accept="image/png, image/jpeg"
              @change="handleFileChange"
              class="text-sm border rounded p-1.5 w-full max-w-md"
            />
            <img
              v-if="signaturePreview"
              :src="signaturePreview"
              alt="ตัวอย่างลายเซ็น"
              class="border rounded bg-white max-h-32 p-2"
            />
          </div>
        </div>

        <p v-if="error" class="error mt-3 text-sm">{{ error }}</p>

        <div class="mt-4 flex items-center gap-4">
          <button
            :disabled="saving || confirming || assignment.status === 'confirmed'"
            @click="saveDraft"
            class="btn"
          >
            {{ saving ? 'กำลังบันทึก...' : 'บันทึกร่าง' }}
          </button>
          <button
            :disabled="saving || confirming || assignment.status === 'confirmed'"
            @click="confirmEvaluation"
            class="bg-emerald-600 hover:bg-emerald-700 text-white rounded px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            {{ confirming ? 'กำลังยืนยัน...' : 'ยืนยันผลประเมิน' }}
          </button>
          <span v-if="saveMessage" class="text-green-600 text-sm font-medium">{{ saveMessage }}</span>
        </div>
      </div>
    </template>
  </section>
</template>