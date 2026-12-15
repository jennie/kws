<script setup lang="ts">
// Home page sketches for the January thin-season conversation with KWS.
// Not linked from anywhere and not for production: each option renders the
// real concert data against a frozen clock (?asof=YYYY-MM-DD, default
// 2027-01-25, the week after Solace) so the client sees their own season.
//   ?option=now  the current layout on that date
//   ?option=a    one list for the rest of the season
//   ?option=b    the whole season stays, played concerts marked as played
//   ?option=c    a short list plus standing sections that don't thin out
definePageMeta({ layout: "default" });
useSeoMeta({ robots: "noindex, nofollow", title: "Home page sketch" });

const route = useRoute();
const option = computed(() => String(route.query.option ?? "now"));
const asOf = computed(() => String(route.query.asof ?? "2027-01-25"));
const now = computed(() => Date.parse(`${asOf.value}T12:00:00-05:00`));

const { data: concerts } = await useAsyncData("sketch-concerts", () =>
  queryCollection("concerts").order("date", "ASC").all(),
);
const all = computed(() => concerts.value ?? []);
const upcoming = computed(() => upcomingConcerts(all.value, now.value));
const next = computed(() => upcoming.value[0]);
const nextPath = computed(() => next.value?.path);
const nextImage = computed(() => heroImage(next.value));
const nextPerformances = computed(() =>
  upcomingPerformances(next.value?.performances, now.value),
);
const nextTicketUrl = computed(
  () => next.value?.ticketUrl ?? nextPerformances.value[0]?.ticketUrl,
);
const nextTicketProvider = computed(
  () => next.value?.ticketProvider ?? nextPerformances.value[0]?.ticketProvider,
);
const leadVenue = computed(() => splitVenue(next.value?.venue));

const seasonStartYear = (value: string) => {
  const d = new Date(value);
  return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
};
const seasonStart = computed(() =>
  next.value ? seasonStartYear(next.value.date) : undefined,
);
const seasonLabel = computed(() =>
  seasonStart.value === undefined
    ? ""
    : `${seasonStart.value}/${String(seasonStart.value + 1).slice(-2)}`,
);
const season = computed(() =>
  all.value.filter((c) => seasonStartYear(c.date) === seasonStart.value),
);
const performanceCount = computed(() =>
  season.value.reduce((sum, c) => sum + (c.performances?.length ?? 1), 0),
);
const lastDate = (c: { date: string; performances?: { date: string }[] | null }) =>
  Math.max(...(c.performances?.length ? c.performances : [c]).map((p) => venueTime(p.date)));
const isPast = (c: { date: string; performances?: { date: string }[] | null }) =>
  lastDate(c) < now.value;

const SERIES_ORDER = ["Masterworks", "Pops", "Baroque & Beyond", "Family"];
const NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const numberWord = (n: number) => NUMBER_WORDS[n] ?? String(n);

type Concert = (typeof all.value)[number];
function groupBySeries(list: Concert[]) {
  const by = new Map<string, Concert[]>();
  for (const c of list) {
    const key = c.series ?? "Other";
    if (!by.has(key)) by.set(key, []);
    by.get(key)!.push(c);
  }
  const keys = [...SERIES_ORDER.filter((s) => by.has(s)), ...[...by.keys()].filter((k) => !SERIES_ORDER.includes(k))];
  return keys.map((series) => ({ series, concerts: by.get(series)! }));
}

// Current layout: upcoming only, next concert pulled out of its group.
const groupedNow = computed(() =>
  groupBySeries(upcoming.value.filter((c) => c.path !== nextPath.value)),
);
// Option A: one list, date order, next concert excluded.
const rest = computed(() => upcoming.value.filter((c) => c.path !== nextPath.value));
// Option B: the whole season by series, past and upcoming, in date order.
const groupedSeason = computed(() =>
  groupBySeries(
    [...season.value]
      .filter((c) => c.path !== nextPath.value)
      .sort((a, b) => venueTime(a.date) - venueTime(b.date)),
  ),
);
const label = (list: Concert[]) => {
  const left = list.filter((c) => !isPast(c)).length;
  const played = list.length - left;
  if (!played) return `${numberWord(list.length)} concert${list.length === 1 ? "" : "s"}`;
  return `${left} to come · ${played} played`;
};
// Same props the home page passes to ConcertCard.
function cardProps(c: Concert) {
  return {
    title: c.title,
    date: c.date,
    venue: c.venue,
    image: heroImage(c)?.src,
    imageAlt: heroImage(c)?.description,
    slug: c.path,
    ticketUrl: c.ticketUrl,
    ticketProvider: c.ticketProvider,
    series: c.series,
    conductor: c.conductor,
    artists: c.artists,
    performances: upcomingPerformances(c.performances, now.value),
  };
}
const lastPlayed = computed(() =>
  season.value.filter(isPast).sort((a, b) => lastDate(b) - lastDate(a))[0],
);
</script>

<template>
  <div class="bg-paper-50">
    <div class="mx-auto max-w-shell px-6 lg:px-10">
      <div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pt-10 pb-6 lg:pt-14">
        <h1 class="font-display text-3xl font-bold text-paper-900">Concerts &amp; events</h1>
        <p class="text-base text-paper-600">
          <span class="font-semibold text-paper-900">{{ performanceCount }} performances</span>
          across the {{ seasonLabel }} season
        </p>
      </div>

      <!-- Lead: next concert (unchanged in every option) -->
      <section v-if="next" class="mb-10 grid border border-paper-900 lg:grid-cols-[1.1fr_1fr]">
        <NuxtLink :to="nextPath" class="block aspect-video border-b border-paper-900 no-underline lg:aspect-auto lg:border-b-0 lg:border-r">
          <NuxtImg v-if="nextImage" :src="nextImage.src" :alt="next.title" width="1600" height="900" fit="cover" :modifiers="{ position: 'top' }" class="h-full w-full object-cover" />
        </NuxtLink>
        <div class="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
          <div class="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span v-if="next.series" class="text-base font-medium text-paper-600">{{ next.series }}</span>
            <span class="kws-eyebrow kws-eyebrow--ink whitespace-nowrap">Next concert</span>
          </div>
          <h2 class="kws-title mb-4 break-words">{{ next.title }}</h2>
          <p v-if="next.description" class="mb-6 max-w-[46ch] text-base text-paper-600 sm:text-lg">{{ next.description }}</p>
          <dl class="mb-7">
            <dd class="text-base text-paper-800">{{ longDate(next.date) }} · {{ timeOf(next.date) }}</dd>
            <dd class="mt-3 text-base text-paper-800">
              {{ leadVenue.name }}<br v-if="leadVenue.city" /><span class="text-paper-600">{{ leadVenue.city }}</span>
            </dd>
          </dl>
          <div><TicketButton :url="nextTicketUrl" :provider="nextTicketProvider" :concert-title="next.title" size="lg" /></div>
        </div>
      </section>

      <!-- NOW: the current layout -->
      <template v-if="option === 'now'">
        <nav v-if="groupedNow.length > 1" class="-mx-6 mb-10 border-y border-paper-300 bg-paper-50 px-6 py-3 lg:-mx-10 lg:px-10">
          <ul class="flex flex-wrap gap-x-6 gap-y-2">
            <li v-for="g in groupedNow" :key="g.series" class="text-base font-medium text-paper-700">{{ g.series }}</li>
          </ul>
        </nav>
        <div class="space-y-12 pb-16 lg:space-y-16">
          <section v-for="g in groupedNow" :key="g.series">
            <div class="mb-6 flex flex-col gap-1 border-b-2 border-paper-900 pb-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
              <h2 class="kws-title-sm">{{ g.series }}</h2>
              <span class="kws-eyebrow sm:whitespace-nowrap">{{ label(g.concerts) }}</span>
            </div>
            <div class="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              <ConcertCard v-for="c in g.concerts" :key="c.path" v-bind="cardProps(c)" />
            </div>
          </section>
        </div>
      </template>

      <!-- A: one list for the rest of the season -->
      <template v-else-if="option === 'a'">
        <section class="pb-16">
          <div class="mb-6 flex flex-col gap-1 border-b-2 border-paper-900 pb-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
            <h2 class="kws-title-sm">Still to come this season</h2>
            <span class="kws-eyebrow sm:whitespace-nowrap">{{ numberWord(rest.length) }} concerts</span>
          </div>
          <div class="grid gap-7 sm:grid-cols-2">
            <ConcertCard v-for="c in rest" :key="c.path" v-bind="cardProps(c)" />
          </div>
        </section>
      </template>

      <!-- B: the whole season stays, played concerts marked -->
      <template v-else-if="option === 'b'">
        <nav class="-mx-6 mb-10 border-y border-paper-300 bg-paper-50 px-6 py-3 lg:-mx-10 lg:px-10">
          <ul class="flex flex-wrap gap-x-6 gap-y-2">
            <li v-for="g in groupedSeason" :key="g.series" class="text-base font-medium text-paper-700">{{ g.series }}</li>
          </ul>
        </nav>
        <div class="space-y-12 pb-16 lg:space-y-16">
          <section v-for="g in groupedSeason" :key="g.series">
            <div class="mb-6 flex flex-col gap-1 border-b-2 border-paper-900 pb-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
              <h2 class="kws-title-sm">{{ g.series }}</h2>
              <span class="kws-eyebrow sm:whitespace-nowrap">{{ label(g.concerts) }}</span>
            </div>
            <div class="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              <template v-for="c in g.concerts" :key="c.path">
                <article v-if="isPast(c)" class="flex h-full flex-col border border-paper-300 bg-paper-100">
                  <NuxtImg v-if="heroImage(c)" :src="heroImage(c)!.src" :alt="c.title" width="600" height="400" fit="cover" :modifiers="{ position: 'top' }" class="block aspect-[3/2] w-full border-b border-paper-300 object-cover grayscale opacity-70" />
                  <div class="flex flex-1 flex-col p-6">
                    <div class="mb-3 flex items-baseline justify-between gap-3">
                      <span class="text-base font-medium text-paper-600">{{ c.series }}</span>
                      <span class="text-base font-medium text-paper-600">Played</span>
                    </div>
                    <h3 class="mb-4 font-display text-xl font-bold leading-[1.15] text-paper-700">{{ c.title }}</h3>
                    <p class="mb-5 text-sm text-paper-700">{{ longDate(c.date) }}</p>
                    <div class="mt-auto border-t border-paper-200 pt-5">
                      <span class="text-base font-semibold text-paper-900 underline">Photos and programme</span>
                    </div>
                  </div>
                </article>
                <ConcertCard v-else v-bind="cardProps(c)" />
              </template>
            </div>
          </section>
        </div>
      </template>

      <!-- C: short list plus standing sections -->
      <template v-else-if="option === 'c'">
        <section class="pb-14">
          <div class="mb-2 flex flex-col gap-1 border-b-2 border-paper-900 pb-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
            <h2 class="kws-title-sm">Still to come this season</h2>
            <span class="kws-eyebrow sm:whitespace-nowrap">{{ numberWord(rest.length) }} concerts</span>
          </div>
          <ul class="divide-y divide-paper-300">
            <li v-for="c in rest" :key="c.path" class="grid gap-x-8 gap-y-3 py-6 md:grid-cols-[13rem_1fr_auto] md:items-center">
              <p class="text-base font-medium text-paper-800">{{ shortDate((upcomingPerformances(c.performances, now)[0] ?? c).date) }}</p>
              <div>
                <p class="text-base text-paper-600">{{ c.series }}<template v-if="c.performances?.length"> · {{ c.performances.length }} performances</template></p>
                <h3 class="font-display text-xl font-bold leading-[1.15] text-paper-900">{{ c.title }}</h3>
                <p class="mt-1 text-base text-paper-700">{{ c.performances?.length ? [...new Set(c.performances.map((p) => splitVenue(p.venue).city.replace(/, ON$/, "")))].join(", ") : splitVenue(c.venue).name }}</p>
              </div>
              <TicketButton :url="c.ticketUrl ?? c.performances?.[0]?.ticketUrl" :provider="c.ticketProvider" :concert-title="c.title" />
            </li>
          </ul>
        </section>
      </template>
    </div>

    <!-- C, continued: full-bleed standing sections -->
    <template v-if="option === 'c'">
      <section class="border-y border-paper-300 bg-paper-100">
        <div class="mx-auto grid max-w-shell gap-10 px-6 py-14 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:px-10">
          <NuxtImg src="/images/orchestra/kws-ensemble.jpg" alt="The KWS on stage" width="1200" height="700" fit="cover" class="aspect-[16/9] w-full border border-paper-300 object-cover" />
          <div>
            <p class="kws-eyebrow mb-3">The orchestra</p>
            <h2 class="kws-title-sm mb-4">Meet the musicians of the KWS</h2>
            <p class="mb-6 max-w-[46ch] text-lg text-paper-700">The players behind every concert, section by section.</p>
            <span class="text-base font-semibold text-paper-900 underline">Meet the orchestra</span>
          </div>
        </div>
      </section>
      <section v-if="lastPlayed" class="mx-auto max-w-shell px-6 py-14 lg:px-10">
        <div class="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <p class="kws-eyebrow mb-3">Last time on stage</p>
            <h2 class="kws-title-sm mb-4">{{ lastPlayed.title }}</h2>
            <p class="mb-6 max-w-[46ch] text-lg text-paper-700">{{ lastPlayed.description }}</p>
            <span class="text-base font-semibold text-paper-900 underline">Photos and programme</span>
          </div>
          <NuxtImg v-if="heroImage(lastPlayed)" :src="heroImage(lastPlayed)!.src" :alt="lastPlayed.title" width="1200" height="700" fit="cover" :modifiers="{ position: 'top' }" class="aspect-[16/9] w-full border border-paper-300 object-cover" />
        </div>
      </section>
      <section class="border-t border-paper-900 bg-paper-900 text-paper-50">
        <div class="mx-auto grid max-w-shell gap-10 px-6 py-14 md:grid-cols-2 lg:px-10">
          <div>
            <h2 class="mb-3 font-display text-2xl font-bold text-paper-50">Hear about next season first</h2>
            <p class="mb-6 max-w-[42ch] text-lg text-paper-200">Season announcements and concert reminders, a few times a year.</p>
            <span class="inline-flex min-h-13 items-center border-2 border-paper-50 px-7 py-3 font-semibold">Join the newsletter</span>
          </div>
          <div>
            <h2 class="mb-3 font-display text-2xl font-bold text-paper-50">Support your symphony</h2>
            <p class="mb-6 max-w-[42ch] text-lg text-paper-200">Donations keep concerts and community programmes running across the region.</p>
            <span class="inline-flex min-h-13 items-center border-2 border-paper-50 bg-paper-50 px-7 py-3 font-semibold text-paper-900">Donate</span>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

