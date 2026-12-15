<script setup lang="ts">
interface Performance {
  date: string
  venue: string
  ticketUrl?: string
  ticketProvider?: string
}

const props = withDefaults(defineProps<{
  title: string
  date: string
  venue?: string
  image?: string
  imageAlt?: string
  poster?: string
  slug: string
  ticketUrl?: string
  ticketProvider?: string
  series?: string
  conductor?: string
  artists?: { name: string; role: string }[]
  performances?: Performance[]
  featured?: boolean
}>(), {
  featured: false
})

// Crop around the face when the photo has a focus point; otherwise the old
// top-anchored crop.
const focus = computed(() => imageFocus(props.image))

const isTouring = computed(() => (props.performances?.length ?? 0) > 0)

const dayNumber = computed(() => {
  const d = new Date(props.date)
  return Number.isNaN(d.getTime()) ? '' : d.getDate()
})

const venueParts = computed(() => splitVenue(props.venue))

// Names in bold capitals, roles in regular weight, per the brand kit's
// "naming guest artists" style.
const performers = computed(() => {
  const list: { name: string; role?: string }[] = []
  if (props.conductor) list.push({ name: props.conductor, role: 'conductor' })
  for (const a of props.artists ?? []) {
    const role = a.role.toLowerCase()
    list.push(a.name.toLowerCase().includes(role) ? { name: a.name } : { name: a.name, role })
  }
  return list
})

const statusLabel = computed(() => {
  if (isTouring.value) {
    const n = props.performances!.length
    return `${n} performance${n === 1 ? '' : 's'}`
  }
  if (props.featured) return 'Next concert'
  return props.ticketUrl ? 'On sale' : 'On sale soon'
})

const imageBroken = ref(false)
const showImage = computed(() => !!(props.poster || props.image) && !imageBroken.value)
const imgRef = ref<{ $el: HTMLImageElement } | null>(null)

onMounted(() => {
  const img = imgRef.value?.$el
  if (img && img.complete && !img.naturalWidth) imageBroken.value = true
})
</script>

<template>
  <article class="group flex h-full flex-col border border-paper-300 bg-paper-50">
    <NuxtLink :to="slug" class="block no-underline" :aria-label="title">
      <NuxtImg
        v-if="showImage && poster"
        ref="imgRef"
        :src="poster"
        :alt="`Poster for ${title}`"
        width="900"
        sizes="100vw sm:50vw lg:440px"
        loading="lazy"
        class="block aspect-[1512/907] w-full border-b border-paper-300"
        @error="imageBroken = true"
      />
      <NuxtImg
        v-else-if="showImage"
        ref="imgRef"
        :src="image"
        :alt="imageAlt || title"
        v-focus="focus"
        width="600"
        :height="focus ? undefined : 400"
        sizes="100vw sm:50vw lg:440px"
        :fit="focus ? undefined : 'cover'"
        :modifiers="focus ? undefined : { position: 'top' }"
        loading="lazy"
        class="block aspect-[1512/907] w-full object-cover border-b border-paper-300"
        @error="imageBroken = true"
      />
      <div
        v-else
        class="kws-card-fallback flex aspect-[1512/907] items-center justify-center border-b border-paper-300 text-paper-50"
      >
        <span class="font-display text-[clamp(3.5rem,12cqw,6rem)] font-medium leading-none">
          {{ dayNumber }}
        </span>
      </div>
    </NuxtLink>

    <div class="@container flex flex-1 flex-col p-6">
      <div class="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span v-if="series" class="whitespace-nowrap text-base font-medium text-paper-600">{{ series }}</span>
        <span :style="`font-size:1rem;line-height:1.4;white-space:nowrap;text-transform:none;letter-spacing:normal;font-weight:${featured ? 600 : 500};color:var(${featured ? '--color-paper-900' : '--color-paper-600'});`">{{ statusLabel }}</span>
      </div>

      <h3 class="mb-4 text-balance font-sans text-xl font-bold leading-[1.15] text-paper-900">
        <NuxtLink :to="slug" class="no-underline hover:underline">{{ title }}</NuxtLink>
      </h3>

      <template v-if="!isTouring">
        <dl class="mb-5">
          <dt class="sr-only">Date and time</dt>
          <dd class="text-sm text-paper-800">
            <time :datetime="isoDate(date)">{{ longDate(date) }} · {{ timeOf(date) }}</time>
          </dd>
          <template v-if="venue">
            <dt class="sr-only">Venue</dt>
            <dd class="mt-2 text-sm text-paper-800">
              {{ venueParts.name }}<br v-if="venueParts.city"><span v-if="venueParts.city" class="text-paper-600">{{ venueParts.city }}</span>
            </dd>
          </template>
        </dl>
        <p v-if="performers.length" class="mb-5 text-sm text-paper-600">
          <template v-for="(p, i) in performers" :key="p.name"><span v-if="i"> · </span><span class="font-bold uppercase tracking-[0.02em] text-paper-800">{{ p.name }}</span><template v-if="p.role">, {{ p.role }}</template></template>
        </p>
        <div class="mt-auto border-t border-paper-200 pt-5">
          <TicketButton :url="ticketUrl" :provider="ticketProvider" :concert-title="title" block />
        </div>
      </template>

      <template v-else>
        <p v-if="performers.length" class="mb-4 text-sm text-paper-600">
          <template v-for="(p, i) in performers" :key="p.name"><span v-if="i"> · </span><span class="font-bold uppercase tracking-[0.02em] text-paper-800">{{ p.name }}</span><template v-if="p.role">, {{ p.role }}</template></template>
        </p>
        <ul class="mt-auto">
          <li
            v-for="(p, i) in performances"
            :key="i"
            :class="[
              'flex flex-col items-start gap-3 py-4 @min-[24rem]:flex-row @min-[24rem]:items-center @min-[24rem]:justify-between @min-[24rem]:gap-4',
              i === 0 ? 'border-t border-paper-400' : 'border-t border-paper-200'
            ]"
          >
            <div>
              <span class="block text-sm font-semibold text-paper-900">
                <time :datetime="isoDate(p.date)">{{ shortDate(p.date) }} · {{ timeOf(p.date) }}</time>
              </span>
              <span class="block text-xs text-paper-600">{{ p.venue }}</span>
            </div>
            <TicketButton :url="p.ticketUrl" :provider="p.ticketProvider" :concert-title="`${title}, ${shortDate(p.date)}`" size="sm" />
          </li>
        </ul>
      </template>
    </div>
  </article>
</template>

<style scoped>
.kws-card-fallback {
  container-type: inline-size;
  background:
    radial-gradient(at 100% 0%, oklch(35% 0.012 45 / 0.55) 0%, transparent 60%),
    radial-gradient(at 0% 100%, oklch(18% 0.01 45 / 0.7) 0%, transparent 65%),
    var(--color-paper-900);
}
</style>
