import router from '@/router/index'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css'
import { useUserStore } from '@/stores/user'
import usePermissionStore from '@/stores/permission'

const whiteList = ['/login']

let isTokenValidated = false

async function validateToken(): Promise<boolean> {
  const userStore = useUserStore()
  if (!userStore.isLoggedIn) {
    return false
  }
  try {
    await userStore.restoreLoginState()
    return true
  } catch (error) {
    console.warn('Token 验证失败:', error)
    userStore.fedLogout()
    return false
  }
}

router.beforeEach(async (to, from, next) => {
  NProgress.start()
  const userStore = useUserStore()
  const permissionStore = usePermissionStore()

  if (userStore.isLoggedIn) {
    if (!isTokenValidated) {
      const valid = await validateToken()
      isTokenValidated = true
      if (!valid) {
        next('/login')
        NProgress.done()
        return
      }
    }

    if (to.path === '/login') {
      next({ path: '/' })
      NProgress.done()
    } else {
      if (permissionStore.addRouters.length === 0) {
        permissionStore.generateRoutes({
          menus: userStore.userInfo.menus,
          username: userStore.userInfo.username,
        })
        permissionStore.addRouters.forEach(route => {
          router.addRoute(route)
        })
        next({ ...to, replace: true })
      } else {
        next()
      }
    }
  } else {
    isTokenValidated = false
    if (whiteList.indexOf(to.path) !== -1) {
      next()
    } else {
      next('/login')
      NProgress.done()
    }
  }
})

router.afterEach(() => {
  NProgress.done()
})

export function resetTokenValidation() {
  isTokenValidated = false
}
