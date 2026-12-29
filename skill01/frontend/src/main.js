// จุดเริ่มต้นของ frontend: โหลด CSS, ตั้งค่า router แล้วแสดง App.vue ในหน้าเว็บ
import { createApp } from "vue";
import './style.css'
import App from "./App.vue";
import router from './router'

createApp(App).use(router).mount('#app')