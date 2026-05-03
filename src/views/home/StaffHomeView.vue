<template>
  <div class="staff-home-page">
    <div class="page-header">
      <div>
        <h2 class="page-title">Staff Home</h2>
        <p class="page-subtitle">Check your shift, assigned tasks, and parking workflow</p>
      </div>

      <el-button type="primary" @click="loadHome">Refresh</el-button>
    </div>

    <el-card shadow="never" class="panel-card">
      <template #header>
        <div class="card-header">Current Shift</div>
      </template>

      <el-descriptions v-loading="loading" :column="5" border>
        <el-descriptions-item label="Name">{{ home.shift.staffName }}</el-descriptions-item>
        <el-descriptions-item label="Role">{{ home.shift.role }}</el-descriptions-item>
        <el-descriptions-item label="Shift">{{ home.shift.shiftTime }}</el-descriptions-item>
        <el-descriptions-item label="Area">{{ home.shift.area }}</el-descriptions-item>
        <el-descriptions-item label="Status">
          <el-tag :type="getStaffStatusType(home.shift.status)">
            {{ home.shift.status }}
          </el-tag>
        </el-descriptions-item>
      </el-descriptions>
    </el-card>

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
        <div class="card-header">My Tasks</div>
      </template>

      <el-table v-loading="loading" :data="home.tasks" style="width: 100%">
        <el-table-column prop="taskNo" label="Task No" width="170" />
        <el-table-column prop="taskType" label="Type" width="120">
          <template #default="scope">
            <el-tag :type="getTaskType(scope.row.taskType)">
              {{ scope.row.taskType }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="orderNo" label="Order No" width="180" />
        <el-table-column prop="plateNumber" label="Plate" width="120" />
        <el-table-column prop="priority" label="Priority" width="110">
          <template #default="scope">
            <el-tag :type="scope.row.priority === 'High' ? 'danger' : 'info'">
              {{ scope.row.priority }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="Status" width="130">
          <template #default="scope">
            <el-tag :type="getTaskStatusType(scope.row.status)">
              {{ scope.row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="location" label="From" />
        <el-table-column prop="target" label="To" />
        <el-table-column label="Action" width="120">
          <template #default="scope">
            <el-button type="primary" link @click="viewOrder(scope.row.orderId)">
              Order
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
import { fetchStaffHome } from '../../api/home'

const router = useRouter()
const loading = ref(false)

const home = reactive({
  shift: {
    staffName: '',
    role: '',
    shiftTime: '',
    area: '',
    status: '',
  },
  summary: [],
  tasks: [],
})

const getStaffStatusType = (status) => {
  const statusMap = {
    Available: 'success',
    Busy: 'warning',
    Break: 'info',
    'On Duty': 'success',
  }

  return statusMap[status] || 'info'
}

const getTaskType = (type) => {
  const typeMap = {
    Pickup: 'warning',
    Parking: 'success',
    Retrieval: 'danger',
    Return: '',
  }

  return typeMap[type] || 'info'
}

const getTaskStatusType = (status) => {
  const statusMap = {
    Waiting: 'warning',
    'In Progress': 'primary',
    Completed: 'success',
  }

  return statusMap[status] || 'info'
}

const loadHome = async () => {
  loading.value = true

  try {
    const result = await fetchStaffHome()

    Object.assign(home, result)
  } catch (error) {
    ElMessage.error(error.message || 'Failed to load staff home')
  } finally {
    loading.value = false
  }
}

const viewOrder = (id) => {
  router.push(`/orders/${id}`)
}

onMounted(() => {
  loadHome()
})
</script>

<style scoped>
.staff-home-page {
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
</style>
