<script setup lang="ts">
// Sketch only: a standing panel that sits in the concert grid and moves up as
// concerts drop off. Same footprint as a ConcertCard.
withDefaults(
  defineProps<{
    title: string;
    text?: string;
    to: string;
    action: string;
    eyebrow?: string;
    image?: string;
    imageAlt?: string;
    credit?: string;
    tone?: "dark" | "light";
  }>(),
  { tone: "light" },
);
</script>

<template>
  <article
    :class="[
      'flex h-full min-h-[26rem] flex-col border',
      tone === 'dark' ? 'border-paper-900 bg-paper-900 text-paper-50' : 'border-paper-300 bg-paper-100 text-paper-900',
    ]"
  >
    <figure v-if="image" class="relative min-h-[14rem] flex-1">
      <NuxtImg :src="image" :alt="imageAlt" width="900" sizes="100vw sm:50vw lg:440px" class="absolute inset-0 h-full w-full object-cover" />
      <figcaption v-if="credit" class="absolute bottom-0 right-0 bg-paper-900 px-2 py-1 text-base text-paper-50">Photo: {{ credit }}</figcaption>
    </figure>
    <div :class="['flex flex-col p-6', image ? '' : 'flex-1 justify-end']">
      <p v-if="eyebrow" :class="['mb-3 text-base font-medium', tone === 'dark' ? 'text-paper-200' : 'text-paper-600']">{{ eyebrow }}</p>
      <h3 :class="['mb-3 font-serif font-normal leading-[1.1]', image ? 'text-3xl' : 'text-4xl', tone === 'dark' ? 'text-paper-50' : 'text-paper-900']">{{ title }}</h3>
      <p v-if="text" :class="['mb-6 text-base', tone === 'dark' ? 'text-paper-200' : 'text-paper-700']">{{ text }}</p>
      <div>
        <NuxtLink
          :to="to"
          :class="[
            'inline-flex min-h-12 items-center border-2 px-6 py-2.5 text-base font-semibold no-underline',
            tone === 'dark' ? 'border-paper-50 bg-paper-50 text-paper-900' : 'border-paper-900 text-paper-900',
          ]"
        >{{ action }}</NuxtLink>
      </div>
    </div>
  </article>
</template>
