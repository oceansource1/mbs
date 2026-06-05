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
        <div class="card-header">
          <span>Available Parking Slots</span>
          <el-button type="primary" link @click="loadAvailableSlots">Refresh Slots</el-button>
        </div>
      </template>

      <div v-loading="slotsLoading" class="available-slot-grid">
        <el-empty
          v-if="!slotsLoading && availableSlots.length === 0"
          description="No available parking slots"
        />
        <button
          v-for="slot in availableSlots"
          :key="slot.id"
          type="button"
          class="available-slot-card"
          @click="selectSlotForNextTask(slot.code)"
        >
          <span class="slot-code">{{ slot.code }}</span>
          <span class="slot-zone">Zone {{ slot.zone }}</span>
          <span class="slot-status">{{ slot.status }}</span>
        </button>
      </div>
    </el-card>

    <el-card shadow="never" class="panel-card">
      <template #header>
        <div class="card-header">My Tasks</div>
      </template>

      <el-table v-loading="loading" :data="home.tasks" style="width: 100%">
        <el-table-column prop="taskNo" label="Task No" width="170" />
        <el-table-column prop="type" label="Type" width="120">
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
        <el-table-column prop="status" label="Status" width="130">
          <template #default="scope">
            <el-tag :type="getTaskStatusType(scope.row.status)">
              {{ scope.row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="location" label="From" />
        <el-table-column prop="target" label="To" />
        <el-table-column label="Parking Slot" width="190">
          <template #default="scope">
            <el-select
              v-if="requiresParkingSlot(scope.row)"
              v-model="selectedSlots[scope.row.id]"
              size="small"
              placeholder="Select slot"
            >
              <el-option
                v-for="slot in availableSlots"
                :key="slot.id"
                :label="slot.code"
                :value="slot.code"
              />
            </el-select>
            <span v-else>{{ scope.row.selectedSlot || scope.row.target }}</span>
          </template>
        </el-table-column>
        <el-table-column label="Action" width="230">
          <template #default="scope">
            <el-button
              v-if="scope.row.status !== 'Completed' && !scope.row.staffConfirmed"
              type="success"
              link
              :loading="confirmingTaskId === scope.row.id"
              :disabled="requiresParkingSlot(scope.row) && !selectedSlots[scope.row.id]"
              @click="handleConfirmTask(scope.row)"
            >
              Confirm Done
            </el-button>
            <el-tag
              v-else-if="scope.row.status !== 'Completed' && scope.row.staffConfirmed"
              type="warning"
            >
              Waiting Customer
            </el-tag>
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
import { confirmStaffTask, fetchStaffHome } from '../../api/home'
import { fetchParkingSlots } from '../../api/parking'

const router = useRouter()
const loading = ref(false)
const slotsLoading = ref(false)
const confirmingTaskId = ref(null)
const availableSlots = ref([])
const selectedSlots = reactive({})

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
    'Pick Up': 'warning',
    Parking: 'success',
    Retrieval: 'danger',
  }

  return typeMap[type] || 'info'
}

const getTaskStatusType = (status) => {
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
    const result = await fetchStaffHome()

    Object.assign(home, result)
  } catch (error) {
    ElMessage.error(error.message || 'Failed to load staff home')
  } finally {
    loading.value = false
  }
}

const loadAvailableSlots = async () => {
  slotsLoading.value = true

  try {
    const result = await fetchParkingSlots({
      status: 'Available',
    })

    availableSlots.value = result.slots
  } catch (error) {
    ElMessage.error(error.message || 'Failed to load available slots')
  } finally {
    slotsLoading.value = false
  }
}

const requiresParkingSlot = (task) => {
  if (task.status === 'Completed') return false
  if (task.staffConfirmed) return false
  if (task.type !== 'Parking') return false

  return !task.selectedSlot || task.target === 'Available slot required'
}

const selectSlotForNextTask = (slotCode) => {
  const task = home.tasks.find((item) => requiresParkingSlot(item))

  if (!task) {
    ElMessage.info('No parking task needs a slot right now')
    return
  }

  selectedSlots[task.id] = slotCode
  ElMessage.success(`Selected ${slotCode} for ${task.taskNo}`)
}

const handleConfirmTask = async (task) => {
  confirmingTaskId.value = task.id

  try {
    await confirmStaffTask(task.id, {
      slotCode: selectedSlots[task.id] || task.selectedSlot || '',
    })

    ElMessage.success('Task confirmed')
    await loadHome()
    await loadAvailableSlots()
  } catch (error) {
    ElMessage.error(error.message || 'Failed to confirm task')
  } finally {
    confirmingTaskId.value = null
  }
}

const viewOrder = (id) => {
  router.push(`/orders/${id}`)
}

onMounted(() => {
  loadHome()
  loadAvailableSlots()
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
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.available-slot-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
  gap: 12px;
  min-height: 120px;
}

.available-slot-card {
  min-height: 92px;
  padding: 12px;
  border: 1px solid #b7eb8f;
  border-radius: 8px;
  background: #f6ffed;
  cursor: pointer;
  text-align: left;
}

.slot-code,
.slot-zone,
.slot-status {
  display: block;
}

.slot-code {
  color: #1f2d3d;
  font-size: 18px;
  font-weight: 700;
}

.slot-zone,
.slot-status {
  margin-top: 6px;
  color: #666;
  font-size: 13px;
}
</style>
