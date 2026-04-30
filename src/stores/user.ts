import { defineStore } from 'pinia'
import { getAdminInfoAPI, adminLoginAPI, adminLogoutAPI } from '@/apis/admin'
import { ref, computed } from 'vue'
import type { LoginParam, UserInfo } from '@/types/admin'
import { ElMessage } from 'element-plus'

export const useUserStore = defineStore(
  'user',
  () => {
    const userInfo = ref<UserInfo>({
      username: '',
      password: '',
      avatar: '',
      roles: [],
      token: '',
      menus: [],
    })

    const rememberMe = ref(false)

    const isLoggedIn = computed(() => {
      return userInfo.value.token !== '' && userInfo.value.token !== null
    })

    const userLogin = async (loginParam: LoginParam, remember: boolean = false) => {
      const res = await adminLoginAPI(loginParam)
      const tokenStr = res.data.tokenHead + res.data.token
      userInfo.value.token = tokenStr
      userInfo.value.username = loginParam.username
      if (remember) {
        rememberMe.value = true
        userInfo.value.password = loginParam.password
      } else {
        rememberMe.value = false
        userInfo.value.password = ''
      }
      await getUserInfo()
    }

    const getUserInfo = async () => {
      const res = await getAdminInfoAPI()
      if (res.data.roles && res.data.roles.length > 0) {
        userInfo.value.roles = res.data.roles
      } else {
        throw new Error('该用户暂未分配角色，请先分配角色！')
      }
      userInfo.value.menus = res.data.menus
      userInfo.value.avatar = res.data.icon
    }

    const userLogout = async () => {
      try {
        await adminLogoutAPI()
        ElMessage.success('退出登录成功')
      } catch (error) {
        console.warn('后端退出登录接口调用失败，已强制前端登出', error)
        ElMessage.warning('退出登录时后端服务异常，已强制登出')
      } finally {
        clearUserState()
      }
    }

    const fedLogout = () => {
      clearUserState()
    }

    const clearUserState = () => {
      userInfo.value.token = ''
      userInfo.value.roles = []
      userInfo.value.menus = []
      userInfo.value.avatar = ''
      if (!rememberMe.value) {
        userInfo.value.username = ''
        userInfo.value.password = ''
      }
    }

    const restoreLoginState = async () => {
      if (!isLoggedIn.value) {
        return false
      }
      try {
        await getUserInfo()
        return true
      } catch (error) {
        console.warn('Token 验证失败，需要重新登录', error)
        clearUserState()
        return false
      }
    }

    return {
      userInfo,
      rememberMe,
      isLoggedIn,
      userLogin,
      getUserInfo,
      userLogout,
      fedLogout,
      clearUserState,
      restoreLoginState,
    }
  },
  {
    persist: {
      key: 'mall-admin-user',
      pick: ['userInfo.username', 'userInfo.password', 'rememberMe'],
    },
  },
)
