import { useUserStore } from '@/stores/user'
import { resetTokenValidation } from '@/router/guard'
import type { CommonResult } from '@/types/common'
import axios, { type AxiosError } from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'
import router from '@/router/index'

const http = axios.create({
  baseURL: import.meta.env.VITE_BASE_SERVER_URL,
  timeout: 10000,
})

http.interceptors.request.use(
  config => {
    const userStore = useUserStore()
    const token = userStore.userInfo.token
    if (token) {
      config.headers.Authorization = token
    }
    return config
  },
  e => Promise.reject(e),
)

function handleUnauthorized() {
  const userStore = useUserStore()
  ElMessageBox.confirm('登录已过期或在其他地方登录，请重新登录', '提示', {
    confirmButtonText: '重新登录',
    cancelButtonText: '取消',
    type: 'warning',
    showCancelButton: false,
  }).then(() => {
    userStore.fedLogout()
    resetTokenValidation()
    router.push('/login')
  }).catch(() => {
    userStore.fedLogout()
    resetTokenValidation()
    router.push('/login')
  })
}

http.interceptors.response.use(
  response => {
    const res: CommonResult<unknown> = response.data
    if (res.code !== 200) {
      if (res.code === 401) {
        handleUnauthorized()
        return Promise.reject(new Error(res.message || '未授权，请重新登录'))
      }
      
      ElMessage({
        message: res.message || '请求失败',
        type: 'error',
        duration: 3 * 1000,
      })
      return Promise.reject(new Error(res.message || 'error'))
    } else {
      return response.data
    }
  },
  (error: AxiosError) => {
    console.error('HTTP请求错误:', error)
    
    if (error.response) {
      const status = error.response.status
      
      switch (status) {
        case 401:
          handleUnauthorized()
          break
        case 403:
          ElMessage({
            message: '没有权限访问该资源',
            type: 'error',
            duration: 3 * 1000,
          })
          break
        case 404:
          ElMessage({
            message: '请求的资源不存在',
            type: 'error',
            duration: 3 * 1000,
          })
          break
        case 500:
          ElMessage({
            message: '服务器内部错误，请稍后重试',
            type: 'error',
            duration: 3 * 1000,
          })
          break
        case 502:
          ElMessage({
            message: '网关错误，请稍后重试',
            type: 'error',
            duration: 3 * 1000,
          })
          break
        case 503:
          ElMessage({
            message: '服务不可用，请稍后重试',
            type: 'error',
            duration: 3 * 1000,
          })
          break
        case 504:
          ElMessage({
            message: '网关超时，请稍后重试',
            type: 'error',
            duration: 3 * 1000,
          })
          break
        default:
          ElMessage({
            message: `请求失败: ${error.message}`,
            type: 'error',
            duration: 3 * 1000,
          })
      }
    } else if (error.request) {
      ElMessage({
        message: '网络连接失败，请检查网络连接',
        type: 'error',
        duration: 3 * 1000,
      })
    } else {
      ElMessage({
        message: `请求配置错误: ${error.message}`,
        type: 'error',
        duration: 3 * 1000,
      })
    }
    
    return Promise.reject(error)
  },
)

export default http
