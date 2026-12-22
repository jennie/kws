<script setup lang="ts">
// Coarse lower bound on the LCE query: the module shows three events, and
// without it the homepage payload carries every event ever entered, a list that
// only grows. A day of slack absorbs the gap between the build container's
// clock and local time; the exact boundary is applied in `lceUpcoming` below.
const lceSince = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

// The two collections are unrelated, so fetch them concurrently rather than
// letting the concert query gate the LCE one.
const [{ data: concerts }, { data: lceEvents }] = await Promise.all([
  useAsyncData("concerts-upcoming", () =>
    queryCollection("concerts").order("date", "ASC").all(),
  ),
  useAsyncData("lce-upcoming", () =>
    queryCollection("lceEvents").where("date", ">=", lceSince).all(),
  ),
]);

const now = useNow();
const upcoming = computed(() => upcomingConcerts(concerts.value ?? [], now.value));

// Three, per the signed SOW. Shows fewer if fewer exist; the section hides
// entirely at zero.
const LCE_MODULE_LIMIT = 3;
const lceUpcoming = computed(() =>
  splitLceEvents(lceEvents.value ?? [], now.value).upcoming.slice(0, LCE_MODULE_LIMIT),
);

const next = computed(() => upcoming.value[0]);
const nextPath = computed(() => next.value?.path);
const nextImage = computed(() => heroImage(next.value));
const nextPoster = computed(() => next.value?.poster);
const nextPerformances = computed(() =>
  upcomingPerformances(next.value?.performances, now.value),
);

// Touring concerts carry ticket links per performance rather than at the top
// level; the hero shows one button regardless, so it falls back to the next
// stop rather than showing "on sale soon" for a concert that's on sale.
const nextTicketUrl = computed(
  () => next.value?.ticketUrl ?? nextPerformances.value[0]?.ticketUrl,
);
const nextTicketProvider = computed(
  () => next.value?.ticketProvider ?? nextPerformances.value[0]?.ticketProvider,
);

// Seasons run September to June, so a date before July belongs to the season
// that began the previous calendar year.
const seasonStartYear = (value: string) => {
  const d = new Date(value);
  return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
};
const seasonStart = computed(() =>
  upcoming.value[0] ? seasonStartYear(upcoming.value[0].date) : undefined,
);
const seasonLabel = computed(() =>
  seasonStart.value === undefined
    ? ""
    : `${seasonStart.value}/${String(seasonStart.value + 1).slice(-2)}`,
);

// The season total, so concerts already played still count once they've
// happened; only the list below is limited to what's upcoming.
// `||`, not `??`: Studio saves a single-date concert with an empty list.
const performanceCount = computed(() =>
  (concerts.value ?? [])
    .filter((c) => seasonStartYear(c.date) === seasonStart.value)
    .reduce((sum, c) => sum + (c.performances?.length || 1), 0),
);

const SERIES_ORDER = ["Masterworks", "Pops", "Baroque & Beyond", "Family"];
const NUMBER_WORDS = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
];
const numberWord = (n: number) => NUMBER_WORDS[n] ?? String(n);

const seriesId = (series: string) =>
  "series-" +
  series
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

function groupLabel(list: { performances?: unknown[] }[]) {
  const allTouring =
    list.length > 0 && list.every((c) => (c.performances?.length ?? 0) > 0);
  const noun = allTouring ? "touring programme" : "concert";
  return `${numberWord(list.length)} ${noun}${list.length === 1 ? "" : "s"}`;
}

const grouped = computed(() => {
  const bySeries = new Map<string, typeof upcoming.value>();
  for (const concert of upcoming.value) {
    // The next concert leads the page and also keeps its place in its series
    // (marked "Next concert" on its card), so a series never looks one short.
    const key = concert.series ?? "Other";
    if (!bySeries.has(key)) bySeries.set(key, []);
    bySeries.get(key)!.push(concert);
  }

  const ordered: {
    series: string;
    id: string;
    label: string;
    concerts: typeof upcoming.value;
  }[] = [];
  const take = (series: string, list: typeof upcoming.value) => {
    ordered.push({
      series,
      id: seriesId(series),
      label: groupLabel(list),
      concerts: list,
    });
  };
  for (const series of SERIES_ORDER) {
    const list = bySeries.get(series);
    if (list) {
      take(series, list);
      bySeries.delete(series);
    }
  }
  for (const [series, list] of bySeries) take(series, list);
  return ordered;
});

// Lead "next concert" feature.
const leadVenue = computed(() => splitVenue(next.value?.venue));

useSeoMeta({
  title: "Kitchener-Waterloo Symphony",
  description:
    "Concerts and events from the Kitchener-Waterloo Symphony, serving the Waterloo Region for 75 years.",
  ogTitle: "Kitchener-Waterloo Symphony",
  ogDescription:
    "Concerts and events from the Kitchener-Waterloo Symphony, serving the Waterloo Region for 75 years.",
});

// Organisation structured data for the knowledge panel.
useHead({
  script: [
    { type: "application/ld+json", innerHTML: ldJson(organisationJsonLd()) },
  ],
});

// Scroll-spy: ink the jump-nav link for the series currently in view.
const activeSeriesId = ref("");
onMounted(() => {
  const sections = Array.from(
    document.querySelectorAll<HTMLElement>("[data-jump-target]"),
  );
  if (sections.length < 2) return;
  const intersecting = new Set<string>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) intersecting.add(e.target.id);
        else intersecting.delete(e.target.id);
      }
      let topId = "";
      let topY = Infinity;
      for (const s of sections) {
        if (!intersecting.has(s.id)) continue;
        const y = s.getBoundingClientRect().top;
        if (y < topY) {
          topY = y;
          topId = s.id;
        }
      }
      if (topId) activeSeriesId.value = topId;
    },
    { rootMargin: "-72px 0px -60% 0px" },
  );
  sections.forEach((s) => observer.observe(s));
  onBeforeUnmount(() => observer.disconnect());
});
</script>

<template>
  <div class="bg-paper-50">
    <div v-if="upcoming.length" class="mx-auto max-w-shell px-6 lg:px-10">
      <div
        class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pt-10 pb-6 lg:pt-14"
      >
        <h1
          class="font-serif text-3xl font-normal tracking-normal text-paper-900"
        >
          Concerts &amp; events
        </h1>
        <p class="text-base text-paper-600">
          <span class="font-semibold text-paper-900"
            >{{ performanceCount }} performances</span
          >
          across the {{ seasonLabel }} season
        </p>
      </div>

      <!-- Lead: next concert -->
      <section
        v-if="next"
        aria-labelledby="lead-title"
        :class="[
          'mb-10 grid border border-paper-900',
          nextPoster ? 'lg:grid-cols-[1.6fr_1fr]' : 'lg:grid-cols-[1.1fr_1fr]',
        ]"
      >
        <!-- A poster is shown whole, never cropped: its title, date and venue
             are part of the artwork. The dark ground only shows if the text
             column runs taller than the poster. -->
        <NuxtLink
          v-if="nextPoster"
          :to="nextPath"
          :aria-label="next.title"
          class="flex items-center border-b border-paper-900 bg-paper-900 no-underline lg:border-b-0 lg:border-r"
        >
          <NuxtImg
            :src="nextPoster.src"
            :alt="nextPoster.description || `Poster for ${next.title}`"
            width="1512"
            sizes="md:100vw lg:60vw"
            fetchpriority="high"
            class="block aspect-[1512/907] w-full"
          />
        </NuxtLink>
        <NuxtLink
          v-else
          :to="nextPath"
          :aria-label="next.title"
          class="block aspect-video border-b border-paper-900 no-underline lg:aspect-auto lg:border-b-0 lg:border-r"
        >
          <NuxtImg
            v-if="nextImage"
            :src="nextImage.src"
            :alt="nextImage.description || next.title"
            width="1600"
            height="900"
            sizes="md:100vw lg:55vw"
            fit="cover"
            :modifiers="{ position: 'top' }"
            fetchpriority="high"
            class="h-full w-full object-cover"
          />
        </NuxtLink>
        <div
          :class="[
            'flex flex-col justify-center p-6 sm:p-8',
            nextPoster ? 'lg:px-10 lg:py-6' : 'lg:p-10',
          ]"
        >
          <!-- The two labels each stay whole: at 360px "Next concert" was
               breaking mid-label against the series name. Wrapping the row
               drops it to its own line instead. -->
          <div class="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span
              v-if="next.series"
              class="text-base font-medium text-paper-600"
              >{{ next.series }}</span
            >
            <span class="kws-eyebrow kws-eyebrow--ink whitespace-nowrap">Next concert</span>
          </div>
          <h2
            id="lead-title"
            class="kws-title mb-4 break-words"
          >
            <NuxtLink :to="nextPath" class="no-underline hover:underline">{{
              next.title
            }}</NuxtLink>
          </h2>
          <!-- Beside a poster the description is left out, so the text column
               stays no taller than the artwork. -->
          <p
            v-if="next.description && !nextPoster"
            class="mb-6 max-w-[46ch] text-base text-paper-600 sm:text-lg"
          >
            {{ next.description }}
          </p>
          <!-- A touring concert is one programme played in several cities.
               Showing only the first stop's date and venue made it read as a
               single show and left the other stops looking missing from the
               series list below, so list every stop here instead. -->
          <div v-if="nextPerformances.length" class="mb-7">
            <p class="text-base font-medium text-paper-800">
              {{ nextPerformances.length }} performance{{ nextPerformances.length === 1 ? "" : "s" }}
            </p>
            <ul class="mt-3">
              <li
                v-for="(p, i) in nextPerformances"
                :key="i"
                class="text-base text-paper-800"
              >
                <time :datetime="isoDate(p.date)">{{ shortDate(p.date) }}</time>
                <span class="text-paper-600"> · {{ splitVenue(p.venue).city }}</span>
              </li>
            </ul>
          </div>
          <dl v-else class="mb-7">
            <dt class="sr-only">Date and time</dt>
            <dd class="text-base text-paper-800">
              {{ longDate(next.date) }} · {{ timeOf(next.date) }}
            </dd>
            <dt class="sr-only">Venue</dt>
            <dd class="mt-3 text-base text-paper-800">
              {{ leadVenue.name }}<br v-if="leadVenue.city" /><span
                v-if="leadVenue.city"
                class="text-paper-600"
                >{{ leadVenue.city }}</span
              >
            </dd>
          </dl>
          <div>
            <TicketButton
              :url="nextTicketUrl"
              :provider="nextTicketProvider"
              :concert-title="next.title"
              size="lg"
            />
          </div>
        </div>
      </section>

      <!-- Sticky section jump-nav -->
      <nav
        v-if="grouped.length > 1"
        aria-label="Jump to section"
        class="sticky top-0 z-20 -mx-6 mb-10 border-y border-paper-300 bg-paper-50 px-6 py-3 lg:-mx-10 lg:px-10"
      >
        <ul class="flex flex-wrap gap-x-6 gap-y-2">
          <li v-for="group in grouped" :key="group.id">
            <a
              :href="`#${group.id}`"
              :aria-current="activeSeriesId === group.id ? 'true' : undefined"
              class="inline-block py-1 -my-1 text-base no-underline hover:text-paper-900 hover:underline"
              :class="
                activeSeriesId === group.id
                  ? 'font-bold text-paper-900'
                  : 'font-medium text-paper-700'
              "
            >
              {{ group.series }}
            </a>
          </li>
          <!-- Community events are not a series, so they hang off the end of
               the data-driven list rather than being faked into `grouped`.
               Guarded on the same condition as the section itself. -->
          <li v-if="lceUpcoming.length">
            <a
              href="#community"
              :aria-current="activeSeriesId === 'community' ? 'true' : undefined"
              class="inline-block py-1 -my-1 text-base no-underline hover:text-paper-900 hover:underline"
              :class="
                activeSeriesId === 'community'
                  ? 'font-bold text-paper-900'
                  : 'font-medium text-paper-700'
              "
            >
              Community
            </a>
          </li>
        </ul>
      </nav>

      <!-- Series groups -->
      <div class="space-y-12 pb-16 lg:space-y-16">
        <section
          v-for="group in grouped"
          :id="group.id"
          :key="group.series"
          data-jump-target
          class="scroll-mt-20"
        >
          <div
            class="mb-6 flex flex-col gap-1 border-b-2 border-paper-900 pb-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
          >
            <h2
              class="kws-title-sm"
            >
              {{ group.series }}
            </h2>
            <span class="kws-eyebrow sm:whitespace-nowrap">{{
              group.label
            }}</span>
          </div>

          <div class="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            <ConcertCard
              v-for="concert in group.concerts"
              :key="concert.path"
              :title="concert.title"
              :date="concert.date"
              :venue="concert.venue"
              :image="heroImage(concert)?.src"
              :image-alt="heroImage(concert)?.description"
              :poster="concert.poster?.src"
              :poster-alt="concert.poster?.description"
              :slug="concert.path"
              :ticket-url="concert.ticketUrl"
              :ticket-provider="concert.ticketProvider"
              :series="concert.series"
              :conductor="concert.conductor"
              :artists="concert.artists"
              :performances="upcomingPerformances(concert.performances, now)"
              :featured="concert.path === nextPath"
            />
          </div>
        </section>
      </div>
    </div>

    <!-- Empty state: season ended -->
    <div v-else class="mx-auto max-w-shell px-6 lg:px-10">
      <section
        aria-label="No upcoming concerts"
        class="py-20 text-center lg:py-28"
      >
        <h1
          class="mx-auto max-w-2xl font-serif text-3xl font-normal tracking-normal leading-[1.15] text-paper-900"
        >
          The next programme is being prepared.
        </h1>
        <p class="mx-auto mt-5 max-w-xl text-lg leading-[1.55] text-paper-700">
          The season concludes shortly. Sign up for season announcements,
          revisit past programmes, or reach us while we finalize the year
          ahead.
        </p>
        <div class="mt-9 flex flex-wrap items-center justify-center gap-4">
          <NuxtLink
            to="/contact"
            class="inline-flex min-h-13 items-center justify-center border-2 border-paper-900 bg-paper-900 px-7 py-3.5 font-semibold text-paper-50 no-underline transition-colors hover:bg-paper-50 hover:text-paper-900"
          >
            Contact us
          </NuxtLink>
          <NuxtLink
            to="/donate"
            class="inline-flex min-h-13 items-center justify-center border-2 border-paper-900 px-7 py-3.5 font-semibold text-paper-900 no-underline transition-colors hover:bg-paper-900 hover:text-paper-50"
          >
            Support the KWS
          </NuxtLink>
        </div>
      </section>
    </div>

    <!--
      Learning & community engagement. Full-bleed band so it reads as its own
      thing next to the season, distinct through tone and structure rather than
      colour. Sits outside the season conditional above so it survives the
      season-ended empty state.
    -->
    <section
      v-if="lceUpcoming.length"
      id="community"
      aria-labelledby="lce-heading"
      data-jump-target
      class="scroll-mt-20 border-y border-paper-300 bg-paper-100"
    >
      <div class="mx-auto max-w-shell px-6 py-12 lg:px-10 lg:py-16">
        <div
          class="mb-8 flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
        >
          <h2
            id="lce-heading"
            class="font-display text-2xl font-bold text-paper-900"
          >
            Learning &amp; community engagement
          </h2>
          <NuxtLink
            to="/community"
            class="text-base font-semibold"
          >
            See all community events
          </NuxtLink>
        </div>

        <!--
          LCE events are listing-only, so a title links to the event's own
          external page (`linkUrl`) in a new tab, the same target as the
          "More about this event" link on /community. Titles without one stay
          plain text.
        -->
        <ul
          class="max-w-4xl divide-y divide-paper-300 border-y border-paper-300"
        >
          <li
            v-for="event in lceUpcoming"
            :key="event.id"
            class="py-5 sm:flex sm:gap-8"
          >
            <p class="text-base font-medium text-paper-600 sm:w-52 sm:shrink-0">
              {{ longDate(eventDateTime(event)) }}
            </p>
            <div class="mt-1 min-w-0 sm:mt-0">
              <h3
                class="font-display text-xl font-bold leading-[1.15] text-paper-900"
              >
                <a
                  v-if="event.linkUrl"
                  :href="event.linkUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="no-underline hover:underline"
                  >{{ event.title
                  }}<span class="sr-only"> (opens in a new tab)</span></a
                >
                <template v-else>{{ event.title }}</template>
              </h3>
              <p class="mt-1 text-base text-paper-800">{{ event.location }}</p>
            </div>
          </li>
        </ul>
      </div>
    </section>
  </div>
</template>
