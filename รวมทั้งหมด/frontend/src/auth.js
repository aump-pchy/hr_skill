// ฟังก์ชันจัดเก็บและอ่านข้อมูลล็อกอิน รวมถึงเลือกหน้าเริ่มต้นตามบทบาทผู้ใช้
export function saveLogin (token, user){
  localStorage.setItem('token', token)
  localStorage.setItem('user', JSON.stringify(user))
}

export function getToken(){
  return localStorage.getItem('token')
}

export function getUser (){
  const txt = localStorage.getItem('user')
  return txt ? JSON.parse(txt) : null
}

export function updateUser(changes){
  const user = getUser()
  if (user) localStorage.setItem('user', JSON.stringify({...user,...changes}))
}

export function logout(){
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

export function homePath(role){
  if(role === 'admin') return'/admin/dashboard'
  if(role === 'committee') return'/committee'
  if(role === 'evaluatee') return'/evaluatee'
  return'/login'
}