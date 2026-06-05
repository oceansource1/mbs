<template>
  <div class="dashboard-page">
    <div class="page-header">
      <div>
        <h2 class="page-title">Admin Home</h2>
        <p class="page-subtitle">Overview of orders, staff workload, and parking capacity</p>
      </div>
    </div>

    <el-row v-loading="loading" :gutter="20" class="kpi-row">
      <el-col v-for="item in summary.kpis" :key="item.label" :span="6">
        <el-card shadow="hover" class="kpi-card">
          <div class="kpi-label">{{ item.label }}</div>
          <div class="kpi-value">{{ item.value }}</div>
          <div class="kpi-extra">{{ item.extra }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="panel-row">
      <el-col :span="12">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">Order Status Overview</div>
          </template>

          <div class="status-list">
            <div
              v-for="item in summary.orderStatusOverview"
              :key="item.name"
              class="status-item"
            >
              <span class="status-name">{{ item.name }}</span>
              <el-tag :type="item.type">{{ item.count }}</el-tag>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">Staff Status Overview</div>
          </template>

          <div class="status-list">
            <div
              v-for="item in summary.staffStatusOverview"
              :key="item.name"
              class="status-item"
            >
              <span class="status-name">{{ item.name }}</span>
              <el-tag :type="item.type">{{ item.count }}</el-tag>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="table-card">
      <template #header>
        <div class="card-header">Recent Orders</div>
      </template>

      <el-table v-loading="loading" :data="summary.recentOrders" style="width: 100%">
        <el-table-column prop="orderNo" label="Order No" width="180" />
        <el-table-column prop="customerName" label="Customer" width="140" />
        <el-table-column prop="plateNumber" label="Plate Number" width="140" />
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
        <el-table-column prop="vehicleType" label="Vehicle Type" width="140" />
        <el-table-column prop="status" label="Status" width="180">
          <template #default="scope">
            <el-tag :type="getStatusTagType(scope.row.status)">
              {{ scope.row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="checkInTime" label="Check-in Time" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { fetchDashboardSummary } from '../../api/dashboard'

const loading = ref(false)

const summary = reactive({
  kpis: [],
  orderStatusOverview: [],
  staffStatusOverview: [],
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

const loadDashboard = async () => {
  loading.value = true

  try {
    const result = await fetchDashboardSummary()

    Object.assign(summary, result)
  } catch (error) {
    ElMessage.error(error.message || 'Failed to load dashboard data')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadDashboard()
})
</script>

<style scoped>
.dashboard-page {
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

.kpi-row,
.panel-row {
  width: 100%;
}

.kpi-card {
  border-radius: 12px;
}

.kpi-label {
  font-size: 14px;
  color: #888;
  margin-bottom: 12px;
}

.kpi-value {
  font-size: 32px;
  font-weight: 700;
  color: #1f2d3d;
  margin-bottom: 8px;
}

.kpi-extra {
  font-size: 13px;
  color: #999;
}

.panel-card,
.table-card {
  border-radius: 12px;
}

.card-header {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.status-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.status-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.status-name {
  color: #333;
  font-size: 14px;
}
</style>
