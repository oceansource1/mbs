import axios from 'axios'

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10000,
})

http.interceptors.request.use((config) => {
  const userInfo = JSON.parse(localStorage.getItem('userInfo') || 'null')
  if (userInfo?.id) {
    config.headers['X-User-Id'] = userInfo.id
  }
  return config
})

http.interceptors.response.use(
  (response) => response.data?.data,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.response?.data?.msg ||
      error.message ||
      'Request failed'

    return Promise.reject(new Error(message))
  },
)

export default http
