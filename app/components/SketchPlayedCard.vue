<script setup lang="ts">
// Sketch only: a concert that has already been performed. No ticket button;
// the card points at the concert's own page for photos and the programme.
const props = withDefaults(defineProps<{
  title: string;
  date: string;
  series?: string;
  image?: string;
  slug: string;
  muted?: boolean;
}>(), { muted: true });
const focus = computed(() => imageFocus(props.image));
</script>

<template>
  <article :class="['flex h-full flex-col border border-paper-300', muted ? 'bg-paper-100' : 'bg-paper-50']">
    <NuxtLink :to="slug" class="block no-underline" :aria-label="title">
      <NuxtImg
        v-if="image"
        v-focus="focus"
        :src="image"
        :alt="title"
        width="600"
        :class="['block aspect-[3/2] w-full border-b border-paper-300 object-cover', muted && 'opacity-75 grayscale']"
      />
    </NuxtLink>
    <div class="flex flex-1 flex-col p-6">
      <div class="mb-3 flex items-baseline justify-between gap-3">
        <span v-if="series" class="text-base font-medium text-paper-600">{{ series }}</span>
        <span class="text-base font-medium text-paper-600">Performed</span>
      </div>
      <h3 class="mb-4 font-serif italic uppercase text-xl font-bold leading-[1.15] text-paper-700">{{ title }}</h3>
      <p class="mb-5 text-sm text-paper-700">{{ longDate(date) }}</p>
      <div class="mt-auto border-t border-paper-200 pt-5">
        <NuxtLink :to="slug" class="text-base font-semibold text-paper-900">Photos and programme</NuxtLink>
      </div>
    </div>
  </article>
</template>
