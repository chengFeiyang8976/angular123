import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import dayjs from 'dayjs'

export function useClock() {
  const now = ref(new Date())
  let timer: ReturnType<typeof setInterval> | undefined

  onMounted(() => {
    timer = setInterval(() => {
      now.value = new Date()
    }, 1000)
  })

  onBeforeUnmount(() => {
    if (timer !== undefined) clearInterval(timer)
  })

  const time = computed(() => dayjs(now.value).format('HH:mm:ss'))
  const date = computed(() => dayjs(now.value).format('YYYY-MM-DD'))

  return { now, time, date }
}
