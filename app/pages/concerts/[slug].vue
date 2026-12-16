<script setup lang="ts">
const route = useRoute()

const { data: concert } = await useAsyncData(`concert-${route.path}`, () =>
  queryCollection('concerts').path(route.path).first()
)

if (!concert.value) {
  throw createError({ statusCode: 404, statusMessage: 'Concert not found', fatal: true })
}

const { data: allConcerts } = await useAsyncData('concerts-all', () =>
  queryCollection('concerts').order('date', 'ASC').all()
)

const isTouring = computed(() => (concert.value?.performances?.length ?? 0) > 0)

const longDescriptionParagraphs = computed(() =>
  (concert.value?.longDescription ?? '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
)

const hero = computed(() => heroImage(concert.value))
const heroCaption = computed(() => imageCaption(hero.value?.credit))

const now = useNow()
const moreInSeries = computed(() =>
  upcomingConcerts(allConcerts.value ?? [], now.value)
    .filter((c) => c.series && c.series === concert.value?.series && c.path !== concert.value?.path)
    .slice(0, 3)
)

useSeoMeta({
  title: () => concert.value?.title,
  description: () => concert.value?.description,
  ogTitle: () => concert.value?.title,
  ogDescription: () => concert.value?.description,
  ogImage: () =>
    hero.value ? ogConcertImage(hero.value.src) : absUrl('/images/og-default.png'),
  // The default alt in app.vue names the brand card; once the image is the
  // concert photo the alt has to follow it.
  ogImageAlt: () => hero.value?.description ?? concert.value?.title
})

// MusicEvent + breadcrumb structured data for Google rich results.
useHead({
  script: [
    { type: 'application/ld+json', innerHTML: ldJson(concertJsonLd(concert.value!, route.path)) },
    { type: 'application/ld+json', innerHTML: ldJson(breadcrumbJsonLd(concert.value!.title, route.path)) }
  ]
})
</script>

<template>
  <article v-if="concert" class="mx-auto max-w-shell px-6 py-12 lg:px-10">
    <NuxtLink to="/" class="inline-block text-base font-medium">
      ← All concerts
    </NuxtLink>

    <!--
      Lead block, after the design team's concert page wireframe: the hero on
      the left and the concert's details and ticket button on the right, in one
      bordered block like the home page lead. Below lg the text comes first, so
      the ticket button still shows on landing without scrolling.

      The hero is never cropped. It is the concert's key art, and a ratio crop
      throws away the detail that makes the photograph worth showing: a 16:9
      crop of the Opera Pops hero cut the conductor's baton out of frame. Only
      width is passed, because passing height too would make the image pipeline
      crop server-side. The image sits whole on a paper ground, and its height
      is bounded because an uncropped portrait would otherwise run taller than
      the viewport.
    -->
    <div :class="['mt-8 grid border border-paper-900', hero && 'lg:grid-cols-[1.1fr_1fr]']">
      <div class="flex flex-col justify-center p-6 sm:p-8 lg:order-2 lg:p-10">
        <p v-if="concert.series" class="text-base font-medium text-paper-600">
          {{ concert.series }}
        </p>
        <h1 class="kws-title mt-2 text-balance break-words">
          {{ concert.title }}
        </h1>

        <p v-if="concert.description" class="mt-5 max-w-[46ch] text-lg text-paper-600">
          {{ concert.description }}
        </p>

        <!-- Single-date meta -->
        <dl v-if="!isTouring" class="mt-6 space-y-2">
          <div>
            <dt class="sr-only">Date and time</dt>
            <dd class="text-lg text-paper-800">{{ longDate(concert.date) }} · {{ timeOf(concert.date) }}</dd>
          </div>
          <div>
            <dt class="sr-only">Venue</dt>
            <dd class="text-lg text-paper-800">{{ concert.venue }}</dd>
          </div>
        </dl>

        <!--
          Touring concerts have one ticket link per stop, so their button jumps
          to the Performances list instead of leaving the site.
        -->
        <div class="mt-8">
          <TicketButton
            v-if="!isTouring"
            :url="concert.ticketUrl"
            :provider="concert.ticketProvider"
            :concert-title="concert.title"
            size="lg"
          />
          <a
            v-else
            href="#performances"
            class="inline-flex min-h-[3.25rem] items-center justify-center gap-2.5 border-2 border-paper-900 bg-paper-900 px-7 py-3.5 font-sans text-lg font-bold text-paper-50 no-underline transition-colors hover:bg-paper-50 hover:text-paper-900"
          >
            Buy tickets
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="round">
              <path d="M12 5v14" />
              <path d="m5 12 7 7 7-7" />
            </svg>
          </a>
        </div>
      </div>

      <figure
        v-if="hero"
        class="flex flex-col items-center justify-center border-t border-paper-900 bg-paper-100 lg:order-1 lg:border-r lg:border-t-0"
      >
        <NuxtImg
          :src="hero.src"
          :alt="hero.description ?? concert.title"
          width="1600"
          sizes="md:100vw lg:55vw"
          fetchpriority="high"
          class="block h-auto max-h-[36rem] w-auto max-w-full"
        />
        <figcaption v-if="heroCaption" class="w-full px-4 py-2 text-base italic text-paper-600">
          {{ heroCaption }}
        </figcaption>
      </figure>
    </div>

    <!-- Long description: under the lead block, above the performers. -->
    <div v-if="longDescriptionParagraphs.length" class="mt-10 max-w-reading space-y-5 text-lg leading-relaxed text-paper-800">
      <p v-for="(paragraph, i) in longDescriptionParagraphs" :key="i">
        {{ paragraph }}
      </p>
    </div>

    <!-- Touring: performances block replaces single date/venue + CTA -->
    <section v-if="isTouring" class="mt-10 max-w-reading" aria-labelledby="performances">
      <h2 id="performances" class="scroll-mt-8 font-display text-2xl font-bold text-paper-900">
        Performances
      </h2>
      <ul class="mt-4 border-t-2 border-paper-900">
        <li
          v-for="(p, i) in concert.performances"
          :key="i"
          class="flex flex-wrap items-center justify-between gap-4 border-b border-paper-200 py-5"
        >
          <div>
            <p class="text-lg font-semibold text-paper-900">{{ longDate(p.date) }} · {{ timeOf(p.date) }}</p>
            <p class="text-base text-paper-600">{{ p.venue }}</p>
          </div>
          <TicketButton :url="p.ticketUrl" :provider="p.ticketProvider" :concert-title="`${concert.title}, ${longDate(p.date)}`" size="lg" />
        </li>
      </ul>
    </section>

    <!-- Performers -->
    <section
      v-if="concert.conductor || concert.artists?.length"
      aria-label="Performers"
      class="mt-14 max-w-reading space-y-1 text-lg text-paper-800"
    >
      <p v-if="concert.conductor">
        <span class="font-semibold">Conductor</span> · {{ concert.conductor }}
      </p>
      <p v-for="artist in concert.artists" :key="artist.name">
        <span class="font-semibold">{{ artist.role }}</span> · {{ artist.name }}
      </p>
    </section>

    <!-- Programme body -->
    <div class="prose mt-10 max-w-reading">
      <ContentRenderer :value="concert" />
    </div>

    <ConcertGallery :images="concert.images.slice(1)" />

    <!-- Repeat CTA for single-date concerts -->
    <div v-if="!isTouring" class="mt-14 border-t border-paper-300 pt-8 max-w-reading">
      <TicketButton :url="concert.ticketUrl" :provider="concert.ticketProvider" :concert-title="concert.title" size="lg" />
    </div>

    <!-- More in series -->
    <section v-if="moreInSeries.length" :aria-label="`More in ${concert.series}`" class="mt-20 max-w-4xl">
      <h2 class="font-display text-2xl font-bold text-paper-900">
        More in {{ concert.series }}
      </h2>
      <!--
        Card at sm and up, same anatomy as the home-page concert card minus the
        series label, venue and ticket button. The earlier 64px thumb was the
        one image on this page still sized like a favicon, and its 3-up row was
        the only block running the full shell width, which made the least
        important content the widest thing here. Mobile keeps the compact row:
        three stacked 3:2 cards cost about 950px of scroll on a phone.
      -->
      <div class="mt-5 grid gap-4 sm:grid-cols-3 sm:gap-6">
        <NuxtLink
          v-for="c in moreInSeries"
          :key="c.path"
          :to="c.path"
          class="flex items-center gap-3 border border-paper-300 p-3 no-underline transition-colors hover:border-paper-900 sm:block sm:p-0"
        >
          <NuxtImg
            :src="heroImage(c)?.src"
            alt=""
            width="318"
            height="212"
            sizes="108px sm:318px"
            fit="cover"
            :modifiers="{ position: 'top' }"
            loading="lazy"
            class="block aspect-[3/2] w-24 shrink-0 border border-paper-300 object-cover sm:w-full sm:border-0 sm:border-b sm:border-paper-300"
          />
          <div class="sm:p-4">
            <span class="block font-display text-lg font-bold leading-tight tracking-[-0.01em] text-paper-900">{{ c.title }}</span>
            <span class="mt-1 block text-base text-paper-600">{{ longDate(c.date) }}</span>
          </div>
        </NuxtLink>
      </div>
    </section>
  </article>
</template>
