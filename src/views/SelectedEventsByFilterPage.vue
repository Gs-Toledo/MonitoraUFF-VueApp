<template>
  <base-user-authenticated>
    <div class="h-full w-full">
      <!-- Barra de timeline -->
      <TimelineBar @update-dates="updateFilterDate" :events="events" />

      <div class="flex flex-col p-4 space-y-4">
        <!-- Skeleton Loader para o select -->
        <template v-if="loading">
          <v-skeleton-loader class="w-full" type="list-item" max-height="50px" />
        </template>

        <!-- Select Múltiplo -->
        <div v-else class="w-full">
          <v-select
            v-model="selectedCameraIds"
            :items="cameraOptions"
            item-value="id"
            item-title="label"
            bg-color="white"
            label="Selecione as Câmeras"
            multiple
            outlined
            class="w-full"
          ></v-select>
          <v-btn
            block
            class="mt-4"
            color="blue"
            variant="tonal"
            :disabled="isSendingRequest"
            @click="searchRecordings"
          >
            Filtrar
          </v-btn>
          <v-btn
            v-if="events.length > 0"
            block
            class="mt-4"
            color="green"
            variant="tonal"
            :disabled="isSendingRequest"
            @click="downloadRecordings"
          >
            <template v-if="isSendingRequest">Baixando, por favor aguarde...</template>
            <template v-else> Baixar Selecionados </template>
          </v-btn>
        </div>

        <!-- Exibição das Câmeras selecionadas -->
        <h3
          v-if="filteredEvents.length > 0 && !loading && !isSendingRequest"
          class="text-xl font-bold"
        >
          Gravações Filtradas:
        </h3>
        <div
          v-if="filteredEvents.length > 0 && !loading && !isSendingRequest"
          class="w-full d-flex"
        >
          <div
            v-for="item in filteredEvents"
            :key="item.cameraId + '-' + item.eventId"
            class="w-full p-4 border rounded-lg shadow-sm"
          >
            <b>{{ item.cameraName }}</b> - Gravação {{ item.eventId }}
            <video
              autoplay
              controls
              muted
              class="w-full mt-2 rounded-lg"
              :ref="(el) => registerVideo(item, el)"
              :src="toBackendUrl(item.videoUrl)"
              @loadedmetadata="setVideoTime(item, $event.target)"
            >
              Seu navegador não é compatível com vídeo HTML5.
            </video>
          </div>
        </div>
        <!-- 
       
        <div
          v-else-if="filteredEvents.length == 0 && !loading && !isSendingRequest"
          class="w-full text-center py-8"
        >
          <p class="text-gray-600">{{ resultMsg }}</p>
        </div>
 -->
        <v-alert v-for="warning in warnings" :key="warning" type="warning" density="compact">
          {{ warning }}
        </v-alert>

        <v-alert v-if="errorMsg" type="error" class="mt-4">
          {{ errorMsg }}
        </v-alert>
      </div>
    </div>
  </base-user-authenticated>
</template>

<script setup lang="ts">
import BaseUserAuthenticated from '@/components/BaseUserAuthenticated.vue'
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue'
import { differenceInSeconds, parseISO } from 'date-fns'
import type { Camera, Recording } from '@/@types/Monitora'
import { MonitoraService } from '@/services/monitoraService'
import { toBackendUrl } from '@/services/api'

interface TimelineFilterParams {
  startDate: Date
  endDate: Date
  selectedDate: Date
}

type RecordingWithCamera = Recording & { cameraName: string }

const TimelineBar = defineAsyncComponent({
  loader: () => import('@/components/TimelineBar.vue')
})

const cameras = ref<Camera[]>([])
const selectedCameraIds = ref<number[]>([])
const filterDate = ref<TimelineFilterParams | null>(null)
const events = ref<RecordingWithCamera[]>([])
const warnings = ref<string[]>([])
const isSendingRequest = ref(false)
const errorMsg = ref('')
const loading = ref(true)

// Câmeras de todas as instâncias em uma única lista; o servidor aparece só como rótulo.
const cameraOptions = computed(() =>
  cameras.value.map((camera) => ({
    id: camera.id,
    label: `${camera.name} (servidor ${camera.zoneminderInstanceId})`
  }))
)

const selectedCameras = computed(() => cameras.value.filter((c) => selectedCameraIds.value.includes(c.id)))

// Para cada câmera, a gravação que contém o instante marcado na linha do tempo.
const filteredEvents = computed<RecordingWithCamera[]>(() => {
  const selected = filterDate.value?.selectedDate
  if (!selected) return []

  const byCamera = new Map<number, RecordingWithCamera>()
  for (const recording of events.value) {
    if (byCamera.has(recording.cameraId)) continue
    if (selected >= parseISO(recording.startTime) && selected <= parseISO(recording.endTime)) {
      byCamera.set(recording.cameraId, recording)
    }
  }
  return [...byCamera.values()]
})

async function loadCameras() {
  try {
    errorMsg.value = ''
    loading.value = true
    cameras.value = await MonitoraService.getCameras()
  } catch (error) {
    errorMsg.value = 'Erro ao carregar as câmeras.'
    console.error(errorMsg.value, error)
  } finally {
    loading.value = false
  }
}

async function searchRecordings() {
  if (selectedCameras.value.length === 0) {
    alert('Escolha ao menos uma câmera.')
    return
  }
  if (!filterDate.value) {
    alert('Selecione uma data.')
    return
  }

  const { startDate, endDate } = filterDate.value
  try {
    isSendingRequest.value = true
    errorMsg.value = ''
    warnings.value = []
    events.value = []

    // Uma requisição por câmera, todas ao backend; ele resolve em qual instância cada uma está.
    const results = await Promise.all(
      selectedCameras.value.map(async (camera) => ({
        camera,
        response: await MonitoraService.getRecordings(camera, startDate, endDate)
      }))
    )

    for (const { camera, response } of results) {
      events.value.push(...response.recordings.map((r) => ({ ...r, cameraName: camera.name })))
      if (!response.instanceReachable) {
        warnings.value.push(`O servidor da câmera ${camera.name} não respondeu; mostrando só as gravações já catalogadas.`)
      }
      if (!camera.isSavingRecords) {
        warnings.value.push(`A câmera ${camera.name} não grava no ZoneMinder; períodos vazios não indicam ausência de atividade.`)
      }
    }
  } catch (error) {
    errorMsg.value = 'Erro ao buscar as gravações.'
    console.error(errorMsg.value, error)
  } finally {
    isSendingRequest.value = false
  }
}

function updateFilterDate(params: TimelineFilterParams) {
  const dayChanged = filterDate.value?.startDate?.getTime() !== params.startDate?.getTime()
  filterDate.value = params
  if (dayChanged) {
    events.value = []
  }
}

// Posiciona cada vídeo no instante escolhido na linha do tempo.
const videoElements = new Map<string, HTMLVideoElement>()

function registerVideo(item: RecordingWithCamera, el: unknown) {
  const key = `${item.cameraId}-${item.eventId}`
  if (el instanceof HTMLVideoElement) videoElements.set(key, el)
  else videoElements.delete(key)
}

function setVideoTime(item: RecordingWithCamera, videoElement: EventTarget | null) {
  const selected = filterDate.value?.selectedDate
  if (!(videoElement instanceof HTMLVideoElement) || !selected) return

  const offset = differenceInSeconds(selected, parseISO(item.startTime))
  videoElement.currentTime = Math.max(0, Math.min(offset, item.lengthSeconds))
}

watch(
  () => filterDate.value?.selectedDate,
  () => {
    for (const item of filteredEvents.value) {
      const el = videoElements.get(`${item.cameraId}-${item.eventId}`)
      if (el && el.readyState >= 1) setVideoTime(item, el)
    }
  }
)

async function downloadRecordings() {
  if (!filterDate.value) return
  try {
    isSendingRequest.value = true
    // Cada câmera vai com a sua instância, ainda que sejam instâncias diferentes (RF10).
    const selection = selectedCameras.value.map((camera) => ({
      zoneminderInstanceId: camera.zoneminderInstanceId,
      cameraId: camera.id
    }))
    await MonitoraService.exportZip(selection, filterDate.value.startDate, filterDate.value.endDate)
  } catch (error) {
    errorMsg.value = 'Erro no download das gravações.'
    console.error(errorMsg.value, error)
  } finally {
    isSendingRequest.value = false
  }
}

onMounted(() => {
  loadCameras()
})
</script>
