import axios from 'axios'
import router from '@/router'
import { useUserStore } from '@/stores/user'
// 创建axios实例
const httpInstance = axios.create({
  baseURL: 'https://pcapi-xiaotuxian-front-devtest.itheima.net',
  timeout: 15000,
})

// axios请求拦截器
httpInstance.interceptors.request.use(
  (config) => {
    // 1. 从pinia获取token数据
    const userStore = useUserStore()
    // 2. 按照后端的要求拼接token数据
    const token = userStore.userInfo.token
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (e) => Promise.reject(e),
)

// axios响应式拦截器
httpInstance.interceptors.response.use(
  (res) => res.data,
  (e) => {
    // 401：token失效，清除用户信息并跳转登录页
    if (e.response && e.response.status === 401) {
      const userStore = useUserStore()
      userStore.clearUserInfo()
      router.push('/login')
    }
    // 这里通过拦截器的方式，来发送提示信息，
    // 这个response是拦截到响应码不是200了就会执行这个
    ElMessage({
      type: 'warning',
      message: e.response?.data?.message || '请求失败',
    })
    return Promise.reject(e)
  },
)

export default httpInstance
