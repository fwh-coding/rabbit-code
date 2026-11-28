// 管理用户信息的仓库
import { ref } from 'vue'
import { defineStore } from 'pinia'
import { loginAPI } from '@/apis/user'

export const useUserStore = defineStore('user', () => {
  // 用户信息（登录成功后由接口返回，含 token）
  const userInfo = ref({})

  // 登录：拿账户密码换用户信息
  const getUserInfo = async ({ account, password }) => {
    const res = await loginAPI({ account, password })
    userInfo.value = res.result
  }

  return {
    userInfo,
    getUserInfo,
  }
})
