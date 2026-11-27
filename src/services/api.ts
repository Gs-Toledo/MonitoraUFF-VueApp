import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import store from '@/store'

/** URL base da API do backend MonitoraUFF (ex.: https://servidor/api). */
export const apiBaseUrl: string = import.meta.env.VITE_API_URL_MONITORA_BACKEND

/**
 * Converte um caminho devolvido pelo backend (ex.: /api/media/video?t=...) em URL
 * absoluta, para uso em <img> e <video>, que não passam pelo Axios.
 */
export function toBackendUrl(path: string): string {
  return new URL(path, new URL(apiBaseUrl).origin).toString()
}

/** Cliente HTTP da interface: fala somente com o backend, nunca com as instâncias. */
const api = axios.create({ baseURL: apiBaseUrl })

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  // Renova a sessão um minuto antes de expirar, para não interromper o operador.
  if (store.state.token && Date.now() >= store.state.tokenTimeout - 60_000) {
    await store.dispatch('refreshToken')
  }

  if (store.state.token) {
    config.headers.Authorization = `Bearer ${store.state.token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined

    // Sessão recusada pelo backend: renova uma vez e repete; se falhar, encerra a sessão.
    if (error.response?.status === 401 && original && !original._retried && store.state.refresh_token) {
      original._retried = true
      try {
        await store.dispatch('refreshToken')
        original.headers.Authorization = `Bearer ${store.state.token}`
        return api(original)
      } catch {
        // tratado abaixo
      }
    }

    if (error.response?.status === 401) {
      const { default: router } = await import('@/router')
      store.dispatch('logout', router)
    }
    return Promise.reject(error)
  }
)

export default api
