// 管理用户信息的仓库
import { ref } from 'vue'
import { defineStore } from 'pinia'
import { loginAPI } from '@/apis/user'

const USER_KEY = 'xtx-user'

export const useUserStore = defineStore('user', () => {
  // 用户信息（含 token）：初始化时从 localStorage 读取，刷新页面不丢失
  const userInfo = ref(JSON.parse(localStorage.getItem(USER_KEY) || '{}'))

  // 登录：拿账户密码换用户信息
  const getUserInfo = async ({ account, password }) => {
    const res = await loginAPI({ account, password })
    userInfo.value = res.result
    // 登录成功后持久化
    localStorage.setItem(USER_KEY, JSON.stringify(userInfo.value))
  }

  // 退出登录：清空内存中的用户信息并删除本地存储
  const clearUserInfo = () => {
    userInfo.value = {}
    localStorage.removeItem(USER_KEY)
  }

  return {
    userInfo,
    getUserInfo,
    clearUserInfo,
  }
})
