<script setup>
// หน้าความคิดเห็น: จัดกลุ่มความคิดเห็นตามหัวข้อและให้เลือกดูทีละหัวข้อ
import { computed, onMounted, ref } from 'vue'
import api, { errorMessage } from '../../api'

const error = ref('')
const comments = ref([])
const selectedTopicId = ref('')
const commentsByTopic = computed(() => {
  // รวมรายการของกรรมการที่อยู่ในหัวข้อเดียวกันไว้ในกลุ่มเดียว
  const topics = new Map()
  for (const comment of comments.value) {
    if (!topics.has(comment.topic_id)) {
      topics.set(comment.topic_id, {
        id: comment.topic_id,
        title: comment.topic_title,
        comments: [],
      })
    }
    topics.get(comment.topic_id).comments.push(comment)
  }
  return [...topics.values()]
})
const selectedTopic = computed(() =>
  commentsByTopic.value.find((topic) => String(topic.id) === 
  selectedTopicId.value)
)
const statusText = {
  pending: 'ยังไม่ประเมิน',
  draft: 'บันทึกร่าง',
  confirmed: 'ยืนยันแล้ว',
}
const roleText = { chair: 'ประธาน', member: 'กรรมการร่วม' }

async function loadComments() {
  error.value = ''
  try {
    const res = await api.get('/evaluatee/comments')
    comments.value = res.data.data
    if (!comments.value.some((comment) => String(comment.topic_id) 
    === selectedTopicId.value)) {
      selectedTopicId.value = comments.value.length ? 
      String(comments.value[0].topic_id) : ''
    }
  } catch (err) {
    error.value = errorMessage(err)
  }
}

onMounted(loadComments)
</script>

<template>
  <section class="max-w-6xl mx-auto p-6">
    <h2 class="text-2xl font-bold text-blue-800 mb-4">ความคิดเห็นของกรรมการ</h2>
    <p v-if="error" class="error">{{ error }}</p>
    <label v-if="commentsByTopic.length" for="comment-topic" 
    class="block text-sm text-gray-600 mb-3">
      เลือกหัวข้อ
      <select id="comment-topic" v-model="selectedTopicId" 
      class="input mt-1">
        <option v-for="topic in commentsByTopic" :key="topic.id" 
        :value="String(topic.id)">
          {{ topic.title }}
        </option>
      </select>
    </label>
    <div v-if="selectedTopic" class="card">
      <div class="mt-3 space-y-3">
        <div v-for="comment in selectedTopic.comments" 
        :key="comment.id" class="border-t pt-3">
          <p class="font-medium">
            {{ comment.committee_name }} 
            ({{ roleText[comment.committee_role] || comment.committee_role }})
            <span class="inline-block text-xs rounded-full px-2 py-0.5 bg-blue-100 text-blue-800 ml-2">
              {{ statusText[comment.status] || comment.status }}</span>
          </p>
          <p class="mt-1 text-gray-700">
            {{ comment.overall_comment || 'ยังไม่มีความคิดเห็น' }}</p>
        </div>
      </div>
    </div>
    <p v-if="!error && !comments.length" class="text-gray-500">
      ยังไม่มีกรรมการที่ได้รับมอบหมาย</p>
  </section>
</template>
