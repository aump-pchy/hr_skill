<script setup>
// หน้ากรอกคะแนนและความคิดเห็นของกรรมการ พร้อมบันทึกร่างหรือยืนยันผลด้วยลายเซ็น
import { ref, watch } from 'vue'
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

// ส่วนจัดการลายเซ็น (แนบไฟล์รูปอย่างเดียว)
const signatureInput = ref(null)
const signatureFile = ref(null)
const signaturePreview = ref('')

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

    const formMap = {}
    for (const ind of data.indicators) {
      formMap[ind.id] = ind.my_score !== null && ind.my_score !== undefined ? ind.my_score : ''
    }
    scoresForm.value = formMap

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
    const formData = getSignatureFormData(false)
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
    saveMessage.value = res.data.message || 'บันทึกร่างสำเร็จ'
  } catch (err) {
    error.value = typeof err === 'string' ? err : errorMessage(err)
  } finally {
    saving.value = false
  }
}

// แปลงไฟล์ลายเซ็นที่เลือกไว้เป็น FormData
function getSignatureFormData(requireSignature = true) {
  const formData = new FormData()
  if (signatureFile.value) {
    formData.append('signature', signatureFile.value)
    return formData
  }
  if (requireSignature && !assignment.value?.signature_path) {
    throw 'กรุณาเลือกไฟล์รูปภาพลายเซ็นก่อนยืนยัน'
  }
  return formData
}

async function confirmEvaluation() {
  error.value = ''
  saveMessage.value = ''

  let formData
  try {
    formData = getSignatureFormData()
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
  <section class="max-w-6xl mx-auto p-6">
    <RouterLink to="/committee" class="text-blue-600 hover:underline cursor-pointer">← กลับไปยังรายการประเมิน</RouterLink>
    <p v-if="loading" class="text-sm text-gray-500 mt-2">กำลังโหลดข้อมูลการประเมิน...</p>
    <p v-else-if="error && !assignment" class="error mt-2">{{ error }}</p>

    <template v-else-if="assignment">
      <div class="flex items-center gap-3 mt-2 mb-1">
        <h2 class="text-2xl font-bold text-blue-800 mb-4 !m-0">ประเมิน: {{ assignment.evaluatee_name }}</h2>
        <span class="inline-block text-xs rounded-full px-2 py-0.5 bg-blue-100 text-blue-800">{{ statusText[assignment.status] || assignment.status }}</span>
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
              <a v-if="ev.url" :href="ev.url" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline cursor-pointer ml-1">
                เปิดลิงก์
              </a>
              <a
                v-else-if="ev.file_path"
                :href="fileUrl(ev.file_path)"
                target="_blank"
                rel="noopener noreferrer"
                class="text-blue-600 hover:underline cursor-pointer ml-1"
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


        <!-- กรณียังไม่ยืนยัน: แนบไฟล์รูปลายเซ็น -->
        <div v-else class="mt-4 pt-4 border-t space-y-2">
          <label class="block text-sm font-medium">แนบไฟล์ลายเซ็น (บังคับก่อนยืนยัน)</label>
          <input
            ref="signatureInput"
            type="file"
            accept="image/png, image/jpeg"
            @change="handleFileChange"
            class="input max-w-md"
          />
          <img
            v-if="signaturePreview"
            :src="signaturePreview"
            alt="ตัวอย่างลายเซ็น"
            class="border rounded bg-white max-h-32 p-2"
          />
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