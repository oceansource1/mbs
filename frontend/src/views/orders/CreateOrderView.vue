<template>
  <div class="create-order-page">
    <div class="page-header">
      <div>
        <h2 class="page-title">Create Order</h2>
        <p class="page-subtitle">Register a new valet parking request</p>
      </div>

      <el-button @click="goBack">Back</el-button>
    </div>

    <el-card shadow="never" class="form-card">
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        class="order-form"
      >
        <div class="section-title">Customer Information</div>

        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="Customer Name" prop="customerName">
              <el-input v-model="form.customerName" placeholder="Enter customer name" />
            </el-form-item>
          </el-col>

          <el-col :span="8">
            <el-form-item label="Phone" prop="phone">
              <el-input v-model="form.phone" placeholder="Enter phone number" />
            </el-form-item>
          </el-col>

          <!-- admin 才能手动指定 VIP；vip 角色自动为 true 仅展示；customer 不显示 -->
          <el-col v-if="authStore.userRole === 'admin'" :span="8">
            <el-form-item label="VIP Order">
              <el-switch v-model="form.isVip" active-text="Yes" inactive-text="No" />
            </el-form-item>
          </el-col>
          <el-col v-else-if="authStore.userRole === 'vip'" :span="8">
            <el-form-item label="VIP Order">
              <el-tag type="danger">VIP</el-tag>
            </el-form-item>
          </el-col>
        </el-row>

        <div class="section-title">Vehicle Information</div>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="Plate Number" prop="plateNumber">
              <el-input v-model="form.plateNumber" placeholder="Enter plate number" />
            </el-form-item>
          </el-col>

          <el-col :span="12">
            <el-form-item label="Vehicle Type" prop="vehicleType">
              <el-input v-model="form.vehicleType" placeholder="Brand / model" />
            </el-form-item>
          </el-col>
        </el-row>

        <div class="section-title">Service Details</div>

        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="Service Type" prop="serviceType">
              <el-select v-model="form.serviceType" placeholder="Select service">
                <el-option label="Parking" value="Parking" />
                <el-option label="Retrieval" value="Retrieval" />
                <el-option label="Pick Up" value="Pick Up" />
              </el-select>
            </el-form-item>
          </el-col>

          <el-col :span="8">
            <el-form-item label="Drop-off Location" prop="dropOffLocation">
              <el-select v-model="form.dropOffLocation" placeholder="Select location">
                <el-option label="Main Entrance" value="Main Entrance" />
                <el-option label="Lobby A" value="Lobby A" />
                <el-option label="Lobby B" value="Lobby B" />
                <el-option label="VIP Entrance" value="VIP Entrance" />
              </el-select>
            </el-form-item>
          </el-col>

          <el-col :span="8">
            <el-form-item label="Pickup Location" prop="pickupLocation">
              <el-select v-model="form.pickupLocation" placeholder="Select location">
                <el-option label="Main Entrance" value="Main Entrance" />
                <el-option label="Lobby A" value="Lobby A" />
                <el-option label="Lobby B" value="Lobby B" />
                <el-option label="VIP Entrance" value="VIP Entrance" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="Expected Pickup Time" prop="expectedPickupTime">
              <el-date-picker
                v-model="form.expectedPickupTime"
                type="datetime"
                placeholder="Select time"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>

          <el-col :span="12">
            <el-form-item label="Remarks">
              <el-input
                v-model="form.remarks"
                type="textarea"
                :rows="3"
                placeholder="Optional notes"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <div class="form-actions">
          <el-button @click="handleReset">Reset</el-button>
          <el-button type="primary" :loading="submitting" @click="handleSubmit">
            Create Order
          </el-button>
        </div>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { createOrder } from '../../api/orders'
import { useAuthStore } from '../../stores/auth'

const router = useRouter()
const authStore = useAuthStore()
const formRef = ref()
const submitting = ref(false)

const form = reactive({
  customerName: '',
  phone: '',
  isVip: authStore.userRole === 'vip',
  plateNumber: '',
  vehicleType: '',
  serviceType: 'Parking',
  dropOffLocation: '',
  pickupLocation: '',
  expectedPickupTime: '',
  remarks: '',
})

const rules = {
  customerName: [{ required: true, message: 'Please enter customer name', trigger: 'blur' }],
  phone: [{ required: true, message: 'Please enter phone number', trigger: 'blur' }],
  plateNumber: [{ required: true, message: 'Please enter plate number', trigger: 'blur' }],
  vehicleType: [{ required: true, message: 'Please enter vehicle type', trigger: 'blur' }],
  serviceType: [{ required: true, message: 'Please select service type', trigger: 'change' }],
  dropOffLocation: [{ required: true, message: 'Please select drop-off location', trigger: 'change' }],
  pickupLocation: [{ required: true, message: 'Please select pickup location', trigger: 'change' }],
}

const formatDateTime = (value) => {
  if (!value) return ''

  const date = value instanceof Date ? value : new Date(value)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${date.getFullYear()}-${month}-${day} ${hours}:${minutes}`
}

const handleSubmit = () => {
  formRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true

    try {
      const result = await createOrder({
        ...form,
        expectedPickupTime: formatDateTime(form.expectedPickupTime),
      })

      ElMessage.success('Order created')
      router.push(`/orders/${result.id}`)
    } catch (error) {
      ElMessage.error(error.message || 'Failed to create order')
    } finally {
      submitting.value = false
    }
  })
}

const handleReset = () => {
  formRef.value.resetFields()
  form.isVip = authStore.userRole === 'vip'
  form.remarks = ''
}

const goBack = () => {
  router.back()
}
</script>

<style scoped>
.create-order-page {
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

.form-card {
  border-radius: 12px;
}

.order-form {
  max-width: 980px;
}

.section-title {
  margin: 10px 0 16px;
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 12px;
}
</style>
