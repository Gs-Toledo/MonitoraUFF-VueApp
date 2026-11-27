import { format } from 'date-fns'
import api from '@/services/api'
import type { Camera, Recording, RecordingsResponse } from '@/@types/Monitora'

// O backend recebe data e hora locais, sem fuso, no mesmo padrão do ZoneMinder.
const toApiDate = (date: Date) => format(date, "yyyy-MM-dd'T'HH:mm:ss")

export interface CameraSelection {
  zoneminderInstanceId: number
  cameraId: number
}

export class MonitoraService {
  /** Câmeras de todas as instâncias ou, se informado, de uma só. */
  static async getCameras(instanceId?: number): Promise<Camera[]> {
    const response = await api.get<Camera[]>('/cameras/all', { params: { instanceId } })
    return response.data
  }

  static async getCamera(id: number): Promise<Camera> {
    const response = await api.get<Camera>(`/cameras/${id}`)
    return response.data
  }

  static async getRecordings(camera: Camera, from: Date, to: Date): Promise<RecordingsResponse> {
    const response = await api.get<RecordingsResponse>(
      `/recordings/instance/${camera.zoneminderInstanceId}/camera/${camera.id}`,
      { params: { from: toApiDate(from), to: toApiDate(to) } }
    )
    return response.data
  }

  static async getRecording(cameraId: number, eventId: string): Promise<Recording> {
    const response = await api.get<Recording>(`/recordings/camera/${cameraId}/event/${eventId}`)
    return response.data
  }

  /** Exporta, em um único ZIP, as gravações das câmeras selecionadas no período. */
  static async exportZip(cameras: CameraSelection[], from: Date, to: Date) {
    const response = await api.post(
      '/export/zip',
      { cameras, startDate: toApiDate(from), endDate: toApiDate(to) },
      { responseType: 'blob' }
    )

    const blob = new Blob([response.data], { type: 'application/zip' })
    const downloadUrl = window.URL.createObjectURL(blob)

    let fileName = `export_${format(new Date(), 'yyyy-MM-dd_HH-mm')}.zip`
    const contentDisposition: string | undefined = response.headers['content-disposition']
    const match = contentDisposition?.match(/filename\*=UTF-8''([^;]+)|filename="?([^";]+)"?/i)
    if (match) {
      fileName = decodeURIComponent(match[1] ?? match[2])
    }

    const link = document.createElement('a')
    link.href = downloadUrl
    link.setAttribute('download', fileName)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(downloadUrl)

    return { success: true, fileName }
  }
}
