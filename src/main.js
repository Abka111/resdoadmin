import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
import './styles.css'

const app = createApp(App).use(router)

// Mounting only once the first navigation has resolved keeps the app from
// flashing the signed-in shell before the auth guard has had its say.
router.isReady().then(() => app.mount('#app'))
