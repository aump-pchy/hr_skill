// Axios client กลางของเว็บ: แนบ token, จัดการ session หมดอายุ และช่วยจัดการไฟล์/ข้อความผิดพลาด
import axios from 'axios'
import {getToken, logout} from './auth'

const API_URL = import.meta.env.VITE_API_URL

const api = axios.create({baseURL: `${API_URL}/api`})

api.interceptors.request.use((config) => {
  // แนบ token ไปกับทุกคำขอที่มีผู้ใช้ล็อกอิน
  const token = getToken()
  if(token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response,
  (err) => {
    // ถ้า token ใช้ไม่ได้ ให้ออกจากระบบ ยกเว้นกรณีกำลังล็อกอิน
    if (err.response?.status === 401 && !err.config?.url?.includes('/auth/login')) {
      logout()
      window.location.href='/login'
    }
    return Promise.reject(err)
  }
)

export function errorMessage(err){
  return err.response?.data?.message || err.message || 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'
}

export function fileUrl(fileName){
  return `${API_URL}/uploads/${encodeURIComponent(fileName)}`
}

export default api
