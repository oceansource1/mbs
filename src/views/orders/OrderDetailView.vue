<template>
  <div class="order-detail-page">
    <div class="page-header">
      <div>
        <h2 class="page-title">Order Detail</h2>
        <p class="page-subtitle">{{ order?.orderNo || 'Loading order information' }}</p>
      </div>

      <div class="header-actions">
        <el-tag v-if="order" :type="order.isVip ? 'danger' : 'info'" size="large">
          {{ order.isVip ? 'VIP' : 'Normal' }}
        </el-tag>
        <el-tag v-if="order" :type="order.priority === 'High' ? 'danger' : 'info'" size="large">
          {{ order.priority }}
        </el-tag>
        <el-tag v-if="order" :type="getStatusTagType(order.status)" size="large">
          {{ order.status }}
        </el-tag>
        <el-button @click="goBack">Back</el-button>
      </div>
    </div>

    <el-card v-if="!loading && !order" shadow="never" class="empty-card">
      <el-empty description="Order not found" />
    </el-card>

    <div v-else v-loading="loading" class="detail-content">
      <el-card v-if="canEditStatus" shadow="never" class="detail-card">
        <template #header>
          <div class="card-header">Status Update</div>
        </template>

        <div class="status-editor">
          <el-select v-model="nextStatus" placeholder="Select status" style="width: 220px">
            <el-option label="Waiting" value="Waiting" />
            <el-option label="In Progress" value="In Progress" />
            <el-option label="Completed" value="Completed" />
            <el-option label="Cancelled" value="Cancelled" />
          </el-select>
          <el-button
            type="primary"
            :loading="savingStatus"
            :disabled="!nextStatus || nextStatus === order?.status"
            @click="handleStatusUpdate"
          >
            Update Status
          </el-button>
        </div>
      </el-card>

      <el-card shadow="never" class="detail-card">
        <template #header>
          <div class="card-header">Order Overview</div>
        </template>

        <el-descriptions :column="3" border>
          <el-descriptions-item label="Order No">{{ order?.orderNo }}</el-descriptions-item>
          <el-descriptions-item label="Check-in Time">{{ order?.checkInTime }}</el-descriptions-item>
          <el-descriptions-item label="Parking Slot">{{ order?.slot }}</el-descriptions-item>
          <el-descriptions-item label="Service Type">{{ order?.serviceType }}</el-descriptions-item>
          <el-descriptions-item label="Staff">{{ order?.staffName }}</el-descriptions-item>
          <el-descriptions-item label="Payment">
            <el-tag :type="order?.paymentStatus === 'Paid' ? 'success' : 'warning'">
              {{ order?.paymentStatus }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="Staff Confirmed">
            {{ order?.staffConfirmed ? 'Yes' : 'No' }}
          </el-descriptions-item>
          <el-descriptions-item label="Customer Confirmed">
            {{ order?.customerConfirmed ? 'Yes' : 'No' }}
          </el-descriptions-item>
          <el-descriptions-item label="Customer Confirmation">
            {{ order?.customerConfirmRequired ? 'Required' : 'Not required' }}
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-card shadow="never" class="detail-card">
            <template #header>
              <div class="card-header">Customer</div>
            </template>

            <el-descriptions :column="1" border>
              <el-descriptions-item label="Name">{{ order?.customerName }}</el-descriptions-item>
              <el-descriptions-item label="Phone">{{ order?.phone }}</el-descriptions-item>
              <el-descriptions-item label="VIP Order">
                <el-tag :type="order?.isVip ? 'danger' : 'info'">
                  {{ order?.isVip ? 'Yes' : 'No' }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="Priority">
                <el-tag :type="order?.priority === 'High' ? 'danger' : 'info'">
                  {{ order?.priority || 'Normal' }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="Drop-off">{{ order?.dropOffLocation }}</el-descriptions-item>
              <el-descriptions-item label="Pickup">{{ order?.pickupLocation }}</el-descriptions-item>
              <el-descriptions-item label="Expected Pickup">
                {{ order?.expectedPickupTime || 'Not set' }}
              </el-descriptions-item>
            </el-descriptions>
          </el-card>
        </el-col>

        <el-col :span="12">
          <el-card shadow="never" class="detail-card">
            <template #header>
              <div class="card-header">Vehicle</div>
            </template>

            <el-descriptions :column="1" border>
              <el-descriptions-item label="Plate Number">{{ order?.plateNumber }}</el-descriptions-item>
              <el-descriptions-item label="Vehicle Type">{{ order?.vehicleType }}</el-descriptions-item>
              <el-descriptions-item label="Fee">{{ formatFee(order?.fee) }}</el-descriptions-item>
              <el-descriptions-item label="Remarks">
                {{ order?.remarks || 'No remarks' }}
              </el-descriptions-item>
            </el-descriptions>
          </el-card>
        </el-col>
      </el-row>

      <el-card shadow="never" class="detail-card">
        <template #header>
          <div class="card-header">Service Timeline</div>
        </template>

        <el-timeline>
          <el-timeline-item
            v-for="item in timeline"
            :key="`${item.time}-${item.title}`"
            :timestamp="item.time"
          >
            {{ item.title }}
          </el-timeline-item>
        </el-timeline>
      </el-card>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { fetchOrderDetail, updateOrderStatus } from '../../api/orders'
import { useAuthStore } from '../../stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const loading = ref(false)
const savingStatus = ref(false)
const order = ref(null)
const nextStatus = ref('')

const timeline = computed(() => order.value?.timeline || [])
const canEditStatus = computed(() => ['admin', 'staff'].includes(authStore.userRole))

const getStatusTagType = (status) => {
  const statusMap = {
    Waiting: 'warning',
    'In Progress': 'primary',
    Completed: 'success',
    Cancelled: 'info',
  }

  return statusMap[status] || 'info'
}

const formatFee = (fee) => {
  if (!fee) return '$0.00'

  return `$${Number(fee).toFixed(2)}`
}

const loadOrder = async () => {
  loading.value = true

  try {
    order.value = await fetchOrderDetail(route.params.id)
    nextStatus.value = order.value?.status || ''
  } catch (error) {
    ElMessage.error(error.message || 'Failed to load order')
  } finally {
    loading.value = false
  }
}

const goBack = () => {
  router.back()
}

const handleStatusUpdate = async () => {
  if (!order.value?.id || !nextStatus.value) return

  savingStatus.value = true

  try {
    order.value = await updateOrderStatus(order.value.id, nextStatus.value)
    ElMessage.success('Order status updated')
  } catch (error) {
    ElMessage.error(error.message || 'Failed to update order status')
  } finally {
    savingStatus.value = false
  }
}

onMounted(() => {
  loadOrder()
})
</script>

<style scoped>
.order-detail-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.page-title {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  color: #1f2d3d;
}

.page-subtitle {
  margin: 8px 0 0;
  color: #666;
  font-size: 14px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.detail-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-height: 240px;
}

.detail-card,
.empty-card {
  border-radius: 12px;
}

.card-header {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.status-editor {
  display: flex;
  align-items: center;
  gap: 12px;
}
</style>
