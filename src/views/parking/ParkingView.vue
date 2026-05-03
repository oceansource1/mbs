<template>
  <div class="parking-page">
    <div class="page-header">
      <div>
        <h2 class="page-title">Parking Slots</h2>
        <p class="page-subtitle">Track slot status, vehicle occupancy, and zone capacity</p>
      </div>

      <el-button type="primary" @click="loadSlots">Refresh</el-button>
    </div>

    <el-card shadow="never" class="filter-card">
      <el-form :inline="true" :model="filters" class="filter-form">
        <el-form-item label="Zone">
          <el-select v-model="filters.zone" clearable placeholder="All zones" style="width: 160px">
            <el-option label="Zone A" value="A" />
            <el-option label="Zone B" value="B" />
            <el-option label="Zone C" value="C" />
          </el-select>
        </el-form-item>

        <el-form-item label="Status">
          <el-select v-model="filters.status" clearable placeholder="All status" style="width: 180px">
            <el-option label="Available" value="Available" />
            <el-option label="Occupied" value="Occupied" />
            <el-option label="Reserved" value="Reserved" />
            <el-option label="Maintenance" value="Maintenance" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleSearch">Search</el-button>
          <el-button @click="handleReset">Reset</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-row v-loading="loading" :gutter="20" class="summary-row">
      <el-col :span="5">
        <el-card shadow="hover" class="summary-card">
          <div class="summary-label">Total</div>
          <div class="summary-value">{{ summary.total }}</div>
        </el-card>
      </el-col>
      <el-col :span="5">
        <el-card shadow="hover" class="summary-card">
          <div class="summary-label">Available</div>
          <div class="summary-value">{{ summary.available }}</div>
        </el-card>
      </el-col>
      <el-col :span="5">
        <el-card shadow="hover" class="summary-card">
          <div class="summary-label">Occupied</div>
          <div class="summary-value">{{ summary.occupied }}</div>
        </el-card>
      </el-col>
      <el-col :span="5">
        <el-card shadow="hover" class="summary-card">
          <div class="summary-label">Reserved</div>
          <div class="summary-value">{{ summary.reserved }}</div>
        </el-card>
      </el-col>
      <el-col :span="4">
        <el-card shadow="hover" class="summary-card">
          <div class="summary-label">Maintenance</div>
          <div class="summary-value">{{ summary.maintenance }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="slots-card">
      <template #header>
        <div class="card-header">Slot Map</div>
      </template>

      <div v-loading="loading" class="slot-grid">
        <button
          v-for="slot in slots"
          :key="slot.id"
          type="button"
          :class="['slot-card', getSlotClass(slot.status)]"
          @click="openSlot(slot)"
        >
          <span class="slot-code">{{ slot.code }}</span>
          <span class="slot-status">{{ slot.status }}</span>
          <span class="slot-plate">{{ slot.plateNumber || 'No vehicle' }}</span>
        </button>
      </div>
    </el-card>

    <el-drawer v-model="drawerVisible" title="Slot Detail" size="360px">
      <el-descriptions v-if="selectedSlot" :column="1" border>
        <el-descriptions-item label="Slot">{{ selectedSlot.code }}</el-descriptions-item>
        <el-descriptions-item label="Zone">Zone {{ selectedSlot.zone }}</el-descriptions-item>
        <el-descriptions-item label="Status">
          <el-tag :type="getStatusTagType(selectedSlot.status)">
            {{ selectedSlot.status }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="Plate">
          {{ selectedSlot.plateNumber || 'No vehicle' }}
        </el-descriptions-item>
        <el-descriptions-item label="Order No">
          {{ selectedSlot.orderNo || 'Not assigned' }}
        </el-descriptions-item>
        <el-descriptions-item label="Vehicle">
          {{ selectedSlot.vehicleType || 'Not assigned' }}
        </el-descriptions-item>
        <el-descriptions-item label="Occupied Since">
          {{ selectedSlot.occupiedSince || 'Not occupied' }}
        </el-descriptions-item>
      </el-descriptions>
    </el-drawer>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { fetchParkingSlots } from '../../api/parking'

const loading = ref(false)
const drawerVisible = ref(false)
const selectedSlot = ref(null)
const slots = ref([])

const filters = reactive({
  zone: '',
  status: '',
})

const summary = reactive({
  total: 0,
  available: 0,
  occupied: 0,
  reserved: 0,
  maintenance: 0,
})

const loadSlots = async () => {
  loading.value = true

  try {
    const result = await fetchParkingSlots(filters)

    slots.value = result.slots
    Object.assign(summary, result.summary)
  } catch (error) {
    ElMessage.error(error.message || 'Failed to load parking slots')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  loadSlots()
}

const handleReset = () => {
  filters.zone = ''
  filters.status = ''
  loadSlots()
}

const openSlot = (slot) => {
  selectedSlot.value = slot
  drawerVisible.value = true
}

const getSlotClass = (status) => `slot-${status.toLowerCase()}`

const getStatusTagType = (status) => {
  const statusMap = {
    Available: 'success',
    Occupied: 'warning',
    Reserved: 'primary',
    Maintenance: 'danger',
  }

  return statusMap[status] || 'info'
}

onMounted(() => {
  loadSlots()
})
</script>

<style scoped>
.parking-page {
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

.filter-card,
.summary-card,
.slots-card {
  border-radius: 12px;
}

.filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 0;
}

.summary-row {
  min-height: 112px;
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

.slot-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 14px;
  min-height: 260px;
}

.slot-card {
  min-height: 118px;
  padding: 14px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  background: #ffffff;
  cursor: pointer;
  text-align: left;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.slot-card:hover {
  border-color: #409eff;
  box-shadow: 0 8px 18px rgba(64, 158, 255, 0.12);
}

.slot-code,
.slot-status,
.slot-plate {
  display: block;
}

.slot-code {
  margin-bottom: 10px;
  color: #1f2d3d;
  font-size: 20px;
  font-weight: 700;
}

.slot-status {
  margin-bottom: 12px;
  font-size: 13px;
  font-weight: 600;
}

.slot-plate {
  color: #666;
  font-size: 13px;
}

.slot-available {
  border-color: #b7eb8f;
  background: #f6ffed;
}

.slot-occupied {
  border-color: #ffd591;
  background: #fff7e6;
}

.slot-reserved {
  border-color: #adc6ff;
  background: #f0f5ff;
}

.slot-maintenance {
  border-color: #ffa39e;
  background: #fff1f0;
}
</style>
