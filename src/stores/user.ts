import { defineStore } from 'pinia'
import { getAdminInfoAPI, adminLoginAPI, adminLogoutAPI } from '@/apis/admin'
import { ref } from 'vue'
import type { LoginParam, UserInfo } from '@/types/admin'

export const useUserStore = defineStore(
  'user',
  () => {
    // 用户信息
    const userInfo = ref<UserInfo>({
      username: '',
      password: '',
      avatar: '',
      roles: [],
      token: '',
      menus: [],
    })

    // 用户登录
    const userLogin = async (loginParam: LoginParam) => {
      const res = await adminLoginAPI(loginParam)
      const tokenStr = res.data.tokenHead + res.data.token
      userInfo.value.token = tokenStr
      userInfo.value.username = loginParam.username
      userInfo.value.password = loginParam.password
      await getUserInfo()
    }

    // 获取用户信息
    const getUserInfo = async () => {
      const res = await getAdminInfoAPI()
      if (res.data.roles && res.data.roles.length > 0) {
        // 验证返回的roles是否是一个非空数组
        userInfo.value.roles = res.data.roles
      } else {
        throw new Error('该用户暂未分配角色，请先分配角色！')
      }
      userInfo.value.menus = res.data.menus
      userInfo.value.avatar = res.data.icon
    }

    // 用户登出
    const userLogout = async () => {
      try {
        await adminLogoutAPI()
      } catch (error) {
        console.error('退出登录API调用失败:', error)
      } finally {
        // 无论API调用是否成功，都清除本地用户信息
        userInfo.value.token = ''
        userInfo.value.roles = []
        userInfo.value.username = ''
        userInfo.value.password = ''
        userInfo.value.avatar = ''
        userInfo.value.menus = []
      }
    }

    // 前端登出
    const fedLogout = () => {
      userInfo.value.token = ''
      userInfo.value.roles = []
      userInfo.value.username = ''
      userInfo.value.password = ''
      userInfo.value.avatar = ''
      userInfo.value.menus = []
    }

    return {
      userInfo,
      userLogin,
      getUserInfo,
      userLogout,
      fedLogout,
    }
  },
  {
    // 持久化配置
    persist: true,
  },
)
