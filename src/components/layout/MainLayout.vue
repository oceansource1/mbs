<template>
  <el-container class="layout-container">
    <el-aside width="220px" class="sidebar">
      <div class="logo">MBS System</div>

      <el-menu
        router
        :default-active="activeMenu"
        background-color="#1f2d3d"
        text-color="#ffffff"
        active-text-color="#ffd04b"
        class="menu"
      >
        <el-menu-item
          v-for="item in menuItems"
          :key="item.path"
          :index="item.path"
        >
          {{ item.label }}
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="header-title">{{ pageTitle }}</div>
        <div class="header-right">
          <el-tag size="small">{{ authStore.roleName }}</el-tag>
          <span class="username">
            {{ authStore.userInfo?.displayName || authStore.userInfo?.username || 'User' }}
          </span>
          <el-button type="danger" plain size="small" @click="handleLogout">
            Logout
          </el-button>
        </div>
      </el-header>

      <el-main class="main-content">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '../../stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const roleMenus = {
  admin: [
    { path: '/admin/home', label: 'Admin Home' },
    { path: '/orders', label: 'Order List' },
    { path: '/orders/create', label: 'Create Order' },
    { path: '/dispatch', label: 'Dispatch Center' },
    { path: '/parking', label: 'Parking Slots' },
    { path: '/profile', label: 'Profile' },
  ],
  customer: [
    { path: '/customer/home', label: 'Customer Home' },
    { path: '/orders', label: 'My Orders' },
    { path: '/orders/create', label: 'Create Order' },
    { path: '/profile', label: 'Profile' },
  ],
  vip: [
    { path: '/customer/home', label: 'VIP Home' },
    { path: '/orders', label: 'My Orders' },
    { path: '/orders/create', label: 'Create VIP Order' },
    { path: '/profile', label: 'Profile' },
  ],
  staff: [
    { path: '/staff/home', label: 'Staff Home' },
    { path: '/dispatch', label: 'Dispatch Center' },
    { path: '/parking', label: 'Parking Slots' },
    { path: '/profile', label: 'Profile' },
  ],
}

const menuItems = computed(() => roleMenus[authStore.userRole] || roleMenus.customer)

const activeMenu = computed(() => {
  if (route.path.startsWith('/orders/') && route.path !== '/orders/create') {
    return menuItems.value.some((item) => item.path === '/orders') ? '/orders' : ''
  }

  return route.path
})

const pageTitle = computed(() => route.meta.title || 'MBS Valet Parking Management System')

const handleLogout = () => {
  authStore.logout()
  ElMessage.success('Logged out')
  router.push('/login')
}
</script>

<style scoped>
.layout-container {
  height: 100vh;
}

.sidebar {
  background-color: #1f2d3d;
  color: white;
}

.logo {
  height: 60px;
  line-height: 60px;
  text-align: center;
  font-size: 20px;
  font-weight: bold;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.menu {
  border-right: none;
}

.header {
  background: #ffffff;
  border-bottom: 1px solid #eaeaea;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.header-title {
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.username {
  color: #333;
  font-size: 14px;
}

.main-content {
  background: #f5f7fa;
  padding: 20px;
}
</style>
