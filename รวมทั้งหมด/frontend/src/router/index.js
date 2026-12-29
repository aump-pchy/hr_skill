// รวม URL ของทุกหน้า และกำหนดว่าหน้าใดเปิดได้เฉพาะ role ใด
import { createRouter, createWebHistory } from 'vue-router'
import { getToken, getUser, homePath } from '../auth'

const routes = [
  { path: '/login', component: () => import('../views/LoginView.vue'), meta: { public: true } },
  { path: '/change-password', component: () => import('../views/ChangePasswordView.vue') },
  { path: '/', redirect: () => homePath(getUser()?.role) },

  { path: '/admin', redirect: '/admin/dashboard', meta: { role: 'admin' } },
  { path: '/admin/dashboard', component: () => import('../views/admin/DashboardView.vue'), meta: { role: 'admin' } },
  { path: '/admin/report', component: () => import('../views/admin/ReportView.vue'), meta: { role: 'admin' } },
  { path: '/admin/users', component: () => import('../views/admin/UsersView.vue'), meta: { role: 'admin' } },
  { path: '/admin/topics', component: () => import('../views/admin/TopicsView.vue'), meta: { role: 'admin' } },
  { path: '/admin/topics/:id/indicators', component: () => import('../views/admin/IndicatorsView.vue'), meta: { role: 'admin' } },
  { path: '/admin/assignments', component: () => import('../views/admin/AssignmentsView.vue'), meta: { role: 'admin' } },

  { path: '/committee', component: () => import('../views/committee/ListView.vue'), meta: { role: 'committee' } },
  { path: '/committee/:id', component: () => import('../views/committee/EvaluateView.vue'), meta: { role: 'committee' } },
  { path: '/committee/:id/result', component: () => import('../views/committee/ResultView.vue'), meta: { role: 'committee' } },

  { path: '/evaluatee', component: () => import('../views/evaluatee/IndicatorsView.vue'), meta: { role: 'evaluatee' } },
  { path: '/evaluatee/profile', component: () => import('../views/evaluatee/ProfileView.vue'), meta: { role: 'evaluatee' } },
  { path: '/evaluatee/comments', component: () => import('../views/evaluatee/CommentsView.vue'), meta: { role: 'evaluatee' } },
  { path: '/evaluatee/print', component: () => import('../views/evaluatee/PrintView.vue'), meta: { role: 'evaluatee' } },

  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({ history: createWebHistory(), routes })

router.beforeEach((to) => {
  if (to.meta.public) return true
  const user = getUser()
  if (!user || !getToken()) return '/login'
  // บังคับเปลี่ยนรหัสผ่านก่อนเข้าใช้งาน และกันผู้ใช้เข้าหน้าของ role อื่น
  if (user.must_change_password && to.path !== '/change-password') return '/change-password' // บังคับเปลี่ยนรหัส (5.2.1)
  if (to.meta.role && to.meta.role !== user.role) return homePath(user.role)
  return true
})

export default router
