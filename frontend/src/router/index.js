import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

import MainLayout from '../components/layout/MainLayout.vue'
import LoginView from '../views/auth/LoginView.vue'
import DashboardView from '../views/dashboard/DashboardView.vue'
import CustomerHomeView from '../views/home/CustomerHomeView.vue'
import StaffHomeView from '../views/home/StaffHomeView.vue'
import ProfileView from '../views/profile/ProfileView.vue'
import OrderListView from '../views/orders/OrderListView.vue'
import CreateOrderView from '../views/orders/CreateOrderView.vue'
import OrderDetailView from '../views/orders/OrderDetailView.vue'
import DispatchView from '../views/dispatch/DispatchView.vue'
import ParkingView from '../views/parking/ParkingView.vue'

const roleHomeMap = {
  admin: '/admin/home',
  customer: '/customer/home',
  vip: '/customer/home',
  staff: '/staff/home',
}

const getRoleHomePath = (role) => roleHomeMap[role] || '/profile'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
  },
  {
    path: '/',
    component: MainLayout,
    children: [
      {
        path: '',
        name: 'home',
        redirect: () => {
          const authStore = useAuthStore()

          return getRoleHomePath(authStore.userRole)
        },
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        redirect: () => {
          const authStore = useAuthStore()

          return getRoleHomePath(authStore.userRole)
        },
      },
      {
        path: 'admin/home',
        name: 'admin-home',
        component: DashboardView,
        meta: {
          title: 'Admin Home',
          roles: ['admin'],
        },
      },
      {
        path: 'customer/home',
        name: 'customer-home',
        component: CustomerHomeView,
        meta: {
          title: 'Customer Home',
          roles: ['customer', 'vip'],
        },
      },
      {
        path: 'staff/home',
        name: 'staff-home',
        component: StaffHomeView,
        meta: {
          title: 'Staff Home',
          roles: ['staff'],
        },
      },
      {
        path: 'profile',
        name: 'profile',
        component: ProfileView,
        meta: {
          title: 'Profile',
          roles: ['admin', 'customer', 'vip', 'staff'],
        },
      },
      {
        path: 'orders',
        name: 'orders',
        component: OrderListView,
        meta: {
          title: 'Order List',
          roles: ['admin', 'customer', 'vip'],
        },
      },
      {
        path: 'orders/create',
        name: 'create-order',
        component: CreateOrderView,
        meta: {
          title: 'Create Order',
          roles: ['admin', 'customer', 'vip'],
        },
      },
      {
        path: 'orders/:id',
        name: 'order-detail',
        component: OrderDetailView,
        meta: {
          title: 'Order Detail',
          roles: ['admin', 'customer', 'vip', 'staff'],
        },
      },
      {
        path: 'dispatch',
        name: 'dispatch',
        component: DispatchView,
        meta: {
          title: 'Dispatch Center',
          roles: ['admin', 'staff'],
        },
      },
      {
        path: 'parking',
        name: 'parking',
        component: ParkingView,
        meta: {
          title: 'Parking Slots',
          roles: ['admin', 'staff'],
        },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore()
  const homePath = getRoleHomePath(authStore.userRole)

  if (to.path !== '/login' && !authStore.isLoggedIn) {
    next('/login')
  } else if (to.path === '/login' && authStore.isLoggedIn) {
    next(homePath)
  } else if (to.path === '/' || to.path === '/dashboard') {
    next(homePath)
  } else if (
    to.meta.roles?.length &&
    !to.meta.roles.includes(authStore.userRole)
  ) {
    next(homePath)
  } else {
    next()
  }
})

export default router
