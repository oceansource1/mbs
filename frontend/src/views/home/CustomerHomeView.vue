<template>
  <div class="customer-home-page">
    <div class="page-header">
      <div>
        <h2 class="page-title">Customer Home</h2>
        <p class="page-subtitle">View your valet orders and create new parking requests</p>
      </div>

      <el-button type="primary" @click="createOrder">Create Order</el-button>
    </div>

    <el-row v-loading="loading" :gutter="20" class="summary-row">
      <el-col v-for="item in home.summary" :key="item.label" :span="6">
        <el-card shadow="hover" class="summary-card">
          <div class="summary-label">{{ item.label }}</div>
          <div class="summary-value">{{ item.value }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="panel-card">
      <template #header>
        <div class="card-header">Current Order</div>
      </template>

      <el-empty v-if="!loading && !home.activeOrder" description="No active order" />

      <el-descriptions v-else v-loading="loading" :column="3" border>
        <el-descriptions-item label="Order No">
          {{ home.activeOrder?.orderNo }}
        </el-descriptions-item>
        <el-descriptions-item label="Plate">
          {{ home.activeOrder?.plateNumber }}
        </el-descriptions-item>
        <el-descriptions-item label="Status">
          <el-tag :type="getStatusTagType(home.activeOrder?.status)">
            {{ home.activeOrder?.status }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="VIP">
          <el-tag :type="home.activeOrder?.isVip ? 'danger' : 'info'">
            {{ home.activeOrder?.isVip ? 'VIP' : 'Normal' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="Priority">
          <el-tag :type="home.activeOrder?.priority === 'High' ? 'danger' : 'info'">
            {{ home.activeOrder?.priority }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="Vehicle">
          {{ home.activeOrder?.vehicleType }}
        </el-descriptions-item>
        <el-descriptions-item label="Parking Slot">
          {{ home.activeOrder?.slot }}
        </el-descriptions-item>
        <el-descriptions-item label="Expected Pickup">
          {{ home.activeOrder?.expectedPickupTime }}
        </el-descriptions-item>
      </el-descriptions>

      <div v-if="home.activeOrder" class="panel-actions">
        <el-button
          v-if="home.activeOrder.customerConfirmRequired"
          type="success"
          :loading="confirmingPickup"
          @click="handleConfirmPickup"
        >
          Confirm Vehicle Received
        </el-button>
        <el-button type="primary" plain @click="viewOrder(home.activeOrder.id)">
          View Detail
        </el-button>
      </div>
    </el-card>

    <el-card shadow="never" class="panel-card">
      <template #header>
        <div class="card-header">Recent Orders</div>
      </template>

      <el-table v-loading="loading" :data="home.recentOrders" style="width: 100%">
        <el-table-column prop="orderNo" label="Order No" width="180" />
        <el-table-column prop="plateNumber" label="Plate" width="140" />
        <el-table-column prop="isVip" label="VIP" width="90">
          <template #default="scope">
            <el-tag :type="scope.row.isVip ? 'danger' : 'info'">
              {{ scope.row.isVip ? 'VIP' : 'Normal' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="priority" label="Priority" width="110">
          <template #default="scope">
            <el-tag :type="scope.row.priority === 'High' ? 'danger' : 'info'">
              {{ scope.row.priority }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="vehicleType" label="Vehicle" />
        <el-table-column prop="status" label="Status" width="160">
          <template #default="scope">
            <el-tag :type="getStatusTagType(scope.row.status)">
              {{ scope.row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="checkInTime" label="Check-in Time" width="180" />
        <el-table-column label="Action" width="120">
          <template #default="scope">
            <el-button type="primary" link @click="viewOrder(scope.row.id)">
              Detail
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { confirmCustomerPickup, fetchCustomerHome } from '../../api/home'

const router = useRouter()
const loading = ref(false)
const confirmingPickup = ref(false)

const home = reactive({
  summary: [],
  activeOrder: null,
  recentOrders: [],
})

const getStatusTagType = (status) => {
  const statusMap = {
    Waiting: 'warning',
    'In Progress': 'primary',
    Completed: 'success',
    Cancelled: 'info',
  }

  return statusMap[status] || 'info'
}

const loadHome = async () => {
  loading.value = true

  try {
    const result = await fetchCustomerHome()

    Object.assign(home, result)
  } catch (error) {
    ElMessage.error(error.message || 'Failed to load customer home')
  } finally {
    loading.value = false
  }
}

const createOrder = () => {
  router.push('/orders/create')
}

const viewOrder = (id) => {
  router.push(`/orders/${id}`)
}

const handleConfirmPickup = async () => {
  if (!home.activeOrder?.id) return

  confirmingPickup.value = true

  try {
    const result = await confirmCustomerPickup(home.activeOrder.id)

    if (result) {
      Object.assign(home.activeOrder, {
        status: result.status,
        customerConfirmed: result.customerConfirmed,
        customerConfirmRequired: result.customerConfirmRequired,
      })
    }

    ElMessage.success('Vehicle received confirmed')
    loadHome()
  } catch (error) {
    ElMessage.error(error.message || 'Failed to confirm vehicle received')
  } finally {
    confirmingPickup.value = false
  }
}

onMounted(() => {
  loadHome()
})
</script>

<style scoped>
.customer-home-page {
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

.summary-row {
  min-height: 112px;
}

.summary-card,
.panel-card {
  border-radius: 12px;
}

.summary-label {
  margin-bottom: 10px;
  color: #888;
  font-size: 14px;
}

.summary-value {
  color: #1f2d3d;
  font-size: 30px;
  font-weight: 700;
}

.card-header {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.panel-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
