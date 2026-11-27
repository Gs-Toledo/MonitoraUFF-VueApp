export interface Camera {
  id: number
  zoneminderInstanceId: number
  name: string
  coordinates: string | null
  isSavingRecords: boolean
  /** Link assinado e temporário do backend para o vídeo ao vivo (MJPEG). */
  liveUrl: string
}

export interface Recording {
  eventId: string
  cameraId: number
  zoneminderInstanceId: number
  /** Data e hora locais, sem fuso (ex.: 2025-06-01T10:00:00). */
  startTime: string
  endTime: string
  lengthSeconds: number
  /** Links assinados e temporários do backend. */
  videoUrl: string
  downloadUrl: string
}

export interface RecordingsResponse {
  /** Falso quando a instância não respondeu e a lista veio só do catálogo. */
  instanceReachable: boolean
  recordings: Recording[]
}

export interface TokenResponse {
  tokenType: string
  accessToken: string
  expiresIn: number
  refreshToken: string
}
