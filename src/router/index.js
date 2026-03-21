import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

import MainLayout from '../components/layout/MainLayout.vue'
import LoginView from '../views/auth/LoginView.vue'
import DashboardView from '../views/dashboard/DashboardView.vue'
import OrderListView from '../views/orders/OrderListView.vue'
import CreateOrderView from '../views/orders/CreateOrderView.vue'
import OrderDetailView from '../views/orders/OrderDetailView.vue'
import DispatchView from '../views/dispatch/DispatchView.vue'
import ParkingView from '../views/parking/ParkingView.vue'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
  },
  {
    path: '/',
    component: MainLayout,
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: DashboardView,
      },
      {
        path: 'orders',
        name: 'orders',
        component: OrderListView,
      },
      {
        path: 'orders/create',
        name: 'create-order',
        component: CreateOrderView,
      },
      {
        path: 'orders/:id',
        name: 'order-detail',
        component: OrderDetailView,
      },
      {
        path: 'dispatch',
        name: 'dispatch',
        component: DispatchView,
      },
      {
        path: 'parking',
        name: 'parking',
        component: ParkingView,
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

  if (to.path !== '/login' && !authStore.isLoggedIn) {
    next('/login')
  } else if (to.path === '/login' && authStore.isLoggedIn) {
    next('/dashboard')
  } else {
    next()
  }
})

export default router