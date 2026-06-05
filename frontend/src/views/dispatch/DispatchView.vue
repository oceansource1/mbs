<template>
  <div class="dispatch-page">
    <div class="page-header">
      <div>
        <h2 class="page-title">Dispatch Center</h2>
        <p class="page-subtitle">Monitor valet tasks and staff availability</p>
      </div>

      <el-button type="primary" @click="loadBoard">Refresh</el-button>
    </div>

    <el-row v-loading="loading" :gutter="20" class="summary-row">
      <el-col v-for="item in board.summary" :key="item.label" :span="6">
        <el-card shadow="hover" class="summary-card">
          <div class="summary-label">{{ item.label }}</div>
          <div class="summary-value">{{ item.value }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20">
      <el-col :span="16">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">
              <span>Task Queue</span>
              <el-radio-group v-model="activeType" size="small">
                <el-radio-button label="All" />
                <el-radio-button label="Pick Up" />
                <el-radio-button label="Parking" />
                <el-radio-button label="Retrieval" />
              </el-radio-group>
            </div>
          </template>

          <el-table v-loading="loading" :data="filteredTasks" style="width: 100%">
            <el-table-column prop="taskNo" label="Task No" width="170" />
            <el-table-column prop="type" label="Type" width="110">
              <template #default="scope">
                <el-tag :type="getTaskType(scope.row.type)">
                  {{ scope.row.type }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="orderNo" label="Order No" width="180" />
            <el-table-column prop="plateNumber" label="Plate" width="120" />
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
            <el-table-column prop="status" label="Status" width="120">
              <template #default="scope">
                <el-tag :type="getStatusType(scope.row.status)">
                  {{ scope.row.status }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="staffName" label="Staff" width="140" />
            <el-table-column label="Action" min-width="100">
              <template #default="scope">
                <el-button type="primary" link @click="viewOrder(scope.row.orderId)">
                  View Order
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <el-col :span="8">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">Staff Board</div>
          </template>

          <div v-loading="loading" class="staff-list">
            <div v-for="staff in board.staff" :key="staff.id" class="staff-item">
              <div class="staff-main">
                <div>
                  <div class="staff-name">{{ staff.name }}</div>
                  <div class="staff-meta">{{ staff.area }} - {{ staff.phone }}</div>
                </div>
                <el-tag :type="getStaffType(staff.status)">
                  {{ staff.status }}
                </el-tag>
              </div>
              <div class="staff-task">{{ staff.currentTask }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { fetchDispatchBoard } from '../../api/dispatch'

const router = useRouter()
const loading = ref(false)
const activeType = ref('All')

const board = reactive({
  summary: [],
  tasks: [],
  staff: [],
})

const filteredTasks = computed(() => {
  if (activeType.value === 'All') return board.tasks

  return board.tasks.filter((task) => task.type === activeType.value)
})

const getTaskType = (type) => {
  const typeMap = {
    'Pick Up': 'warning',
    Parking: 'success',
    Retrieval: 'danger',
  }

  return typeMap[type] || 'info'
}

const getStatusType = (status) => {
  const statusMap = {
    Waiting: 'warning',
    'In Progress': 'primary',
    Completed: 'success',
    Cancelled: 'info',
  }

  return statusMap[status] || 'info'
}

const getStaffType = (status) => {
  const statusMap = {
    Available: 'success',
    Busy: 'warning',
    Break: 'info',
  }

  return statusMap[status] || 'info'
}

const loadBoard = async () => {
  loading.value = true

  try {
    const result = await fetchDispatchBoard()

    Object.assign(board, result)
  } catch (error) {
    ElMessage.error(error.message || 'Failed to load dispatch board')
  } finally {
    loading.value = false
  }
}

const viewOrder = (orderId) => {
  router.push(`/orders/${orderId}`)
}

onMounted(() => {
  loadBoard()
})
</script>

<style scoped>
.dispatch-page {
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
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.staff-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 360px;
}

.staff-item {
  padding: 14px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  background: #ffffff;
}

.staff-main {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.staff-name {
  color: #1f2d3d;
  font-size: 15px;
  font-weight: 600;
}

.staff-meta,
.staff-task {
  color: #777;
  font-size: 13px;
}

.staff-task {
  margin-top: 10px;
}
</style>
