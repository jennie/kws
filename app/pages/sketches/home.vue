<script setup lang="ts">
import CurrentHome from "../index.vue";

// Home page sketches for the late-season conversation with KWS. Not linked
// from anywhere and not for production: each option renders the real concert
// data against a frozen clock (?asof=YYYY-MM-DD, default 2027-01-25, the week
// after Solace) so the client sees their own season.
//   ?option=now     the live home page itself, with its clock frozen
//   ?option=season  the whole season stays; upcoming first, performed after
//   ?option=list    a short list plus sections that don't thin out
//   ?option=banners standing panels that move up as concerts drop off
// Season and list carry the newsletter and donation band and link to the past
// concerts archive (/sketches/past). Placeholder copy is lorem ipsum.
useSeoMeta({ robots: "noindex, nofollow", title: "Home page sketch" });

const route = useRoute();
const option = computed(() => String(route.query.option ?? "now"));
const asOf = computed(() => String(route.query.asof ?? "2027-01-25"));
const now = computed(() => venueTime(`${asOf.value}T12:00:00`));

// The live page cuts its lists against useNow(), which moves to the visitor's
// clock once mounted. Hold that shared clock at the sketch date instead.
const liveClock = useState("now", () => now.value);
liveClock.value = now.value;
if (import.meta.client) {
  watch(
    [liveClock, now],
    () => {
      if (liveClock.value !== now.value) liveClock.value = now.value;
    },
    { flush: "sync" },
  );
}

const [{ data: concerts }, { data: lceEvents }] = await Promise.all([
  useAsyncData("sketch-concerts", () =>
    queryCollection("concerts").order("date", "ASC").all(),
  ),
  useAsyncData("sketch-lce", () => queryCollection("lceEvents").all()),
]);
// Community events fill out the page as the season thins (Misha's note).
const lceUpcoming = computed(() =>
  splitLceEvents(lceEvents.value ?? [], now.value).upcoming.slice(0, 3),
);
type Concert = NonNullable<typeof concerts.value>[number];
const all = computed(() => concerts.value ?? []);
const upcoming = computed(() => upcomingConcerts(all.value, now.value));
const next = computed(() => upcoming.value[0]);
const nextPath = computed(() => next.value?.path);
const nextPoster = computed(() => next.value?.poster);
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

// The season the sketch date falls in (September to June).
const seasonStartYear = (value: string | number) => {
  const d = new Date(value);
  return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
};
const seasonStart = computed(() => seasonStartYear(now.value));
const seasonLabel = computed(
  () => `${seasonStart.value}/${String(seasonStart.value + 1).slice(-2)}`,
);
const season = computed(() =>
  all.value.filter((c) => seasonStartYear(c.date) === seasonStart.value),
);
const performanceCount = computed(() =>
  season.value.reduce((sum, c) => sum + (c.performances?.length || 1), 0),
);
const lastDate = (c: Concert) =>
  Math.max(...(c.performances?.length ? c.performances : [c]).map((p) => venueTime(p.date)));
const isPast = (c: Concert) => lastDate(c) < now.value;
const performed = computed(() =>
  season.value.filter(isPast).sort((a, b) => lastDate(a) - lastDate(b)),
);
const lastPerformed = computed(() => performed.value[performed.value.length - 1]);

const SERIES_ORDER = ["Masterworks", "Pops", "Baroque & Beyond", "Family"];
const NUMBER_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const numberWord = (n: number) => NUMBER_WORDS[n] ?? String(n);

function groupBySeries(list: Concert[]) {
  const by = new Map<string, Concert[]>();
  for (const c of list) {
    const key = c.series ?? "Other";
    if (!by.has(key)) by.set(key, []);
    by.get(key)!.push(c);
  }
  const keys = [
    ...SERIES_ORDER.filter((s) => by.has(s)),
    ...[...by.keys()].filter((k) => !SERIES_ORDER.includes(k)),
  ];
  return keys.map((series) => ({ series, concerts: by.get(series)! }));
}

// Whole season: within each series, what you can still buy first (by next
// show), then what's been performed (by date).
// The next concert stays listed in its series as well as in the lead.
const groupedSeason = computed(() =>
  groupBySeries([...upcoming.value, ...performed.value]),
);
const rest = computed(() => upcoming.value.filter((c) => c.path !== nextPath.value));

const groupLabel = (list: Concert[]) => {
  const left = list.filter((c) => !isPast(c)).length;
  const done = list.length - left;
  if (!done) return `${numberWord(left)} concert${left === 1 ? "" : "s"}`;
  if (!left) return `${numberWord(done)} performed`;
  return `${left} to come · ${done} performed`;
};

function cardProps(c: Concert) {
  return {
    title: c.title,
    date: c.date,
    venue: c.venue,
    image: heroImage(c)?.src,
    imageAlt: heroImage(c)?.description,
    poster: c.poster?.src,
    posterAlt: c.poster?.description,
    slug: c.path,
    ticketUrl: c.ticketUrl,
    ticketProvider: c.ticketProvider,
    series: c.series,
    conductor: c.conductor,
    artists: c.artists,
    performances: upcomingPerformances(c.performances, now.value),
  };
}
// Banners: the grid under the lead always holds at least two full rows of
// three. Concerts come first and the standing panels take whatever is left, so
// they rise as the season thins. Text is the site's own copy.
const { data: musicians } = await useAsyncData("sketch-musicians", () =>
  queryCollection("musicians").all(),
);
// Picked once per visit on the server, so the page doesn't change on load.
const pick = useState("sketch-musician", () => Math.random());
const musician = computed(() => {
  const list = musicians.value ?? [];
  return list[Math.floor(pick.value * list.length)];
});
const LOREM =
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";
const PANELS = computed(() => [
  {
    title: "Support the KWS",
    text: "Support the Kitchener-Waterloo Symphony with a tax-deductible donation through Canada Helps.",
    to: "/donate",
    action: "Donate",
    tone: "dark" as const,
  },
  {
    title: "Meet the musicians",
    text: "The musicians of the Kitchener-Waterloo Symphony, by section and instrument.",
    to: "/about/orchestra",
    action: "Meet the orchestra",
    image: "/images/orchestra/kws-ensemble.jpg",
    imageAlt: "The KWS on stage",
    credit: "Dahlia Katz",
  },
  {
    title: "Learning & community engagement",
    text: "The KWS brings musicians into schools, libraries, festivals, and community spaces across Waterloo Region.",
    to: "/community",
    action: "Community events",
    image: "/images/lce/2027-02-02-pub-series-brass.jpg",
    imageAlt: "The KWS brass quintet playing to a full room at Arabella Park",
    credit: "Sarah Willoughby Photography",
  },
  {
    title: musician.value?.name ?? "",
    eyebrow: [musician.value?.chair, musician.value?.instrument].filter(Boolean).join(", "),
    text: LOREM,
    to: "/about/orchestra",
    action: "Meet the orchestra",
  },
  {
    title: "Newsletter",
    text: "Subscribe for season announcements and concert reminders.",
    to: newsletterUrl,
    action: "Subscribe",
    tone: "dark" as const,
  },
  {
    title: "About the KWS",
    text: "Meet the musicians, board, and staff of the Kitchener-Waterloo Symphony.",
    to: "/about",
    action: "About us",
  },
]);
const panels = computed(() => {
  const n = rest.value.length;
  const cells = Math.max(6, Math.ceil((n + 1) / 3) * 3);
  return PANELS.value.slice(0, cells - n);
});
const showsLeft = (c: Concert) => upcomingPerformances(c.performances, now.value);
const seriesId = (series: string) =>
  "series-" + series.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const newsletterUrl =
  "https://kwsymphony.us8.list-manage.com/subscribe?u=1135719e20fe09076414f20d6&id=bf756c6648";
const pastLink = computed(() => `/sketches/past?asof=${asOf.value}`);
const cities = (c: Concert) =>
  [...new Set(showsLeft(c).map((p) => splitVenue(p.venue).city.replace(/, ON$/, "")))].join(", ");
</script>

<template>
  <CurrentHome v-if="option === 'now'" />
  <div v-else class="bg-paper-50">
    <div class="mx-auto max-w-shell px-6 lg:px-10">
      <div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pt-10 pb-6 lg:pt-14">
        <h1 class="font-serif text-3xl font-normal text-paper-900">Concerts &amp; events</h1>
        <p class="text-base text-paper-600">
          <span class="font-semibold text-paper-900">{{ performanceCount }} performances</span>
          across the {{ seasonLabel }} season
        </p>
      </div>

      <!-- Lead: next concert -->
      <section v-if="next" :class="['mb-10 grid border border-paper-900', nextPoster ? 'lg:grid-cols-[1.6fr_1fr]' : 'lg:grid-cols-[1.1fr_1fr]']">
        <NuxtLink v-if="nextPoster" :to="nextPath" :aria-label="next.title" class="flex items-center border-b border-paper-900 bg-paper-900 no-underline lg:border-b-0 lg:border-r">
          <NuxtImg :src="nextPoster.src" :alt="nextPoster.description || `Poster for ${next.title}`" width="1512" sizes="md:100vw lg:60vw" class="block aspect-[1512/907] w-full" />
        </NuxtLink>
        <div :class="['flex flex-col justify-center p-6 sm:p-8', nextPoster ? 'lg:px-10 lg:py-6' : 'lg:p-10']">
          <div class="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span v-if="next.series" class="text-base font-medium text-paper-600">{{ next.series }}</span>
            <span class="kws-eyebrow kws-eyebrow--ink whitespace-nowrap">Next concert</span>
          </div>
          <h2 class="kws-title mb-4 break-words">{{ next.title }}</h2>
          <p v-if="next.description && !nextPoster" class="mb-6 max-w-[46ch] text-base text-paper-600 sm:text-lg">{{ next.description }}</p>
          <div v-if="nextPerformances.length" class="mb-7">
            <p class="text-base font-medium text-paper-800">{{ nextPerformances.length }} performance{{ nextPerformances.length === 1 ? "" : "s" }}</p>
            <ul class="mt-3">
              <li v-for="p in nextPerformances" :key="p.date" class="text-base text-paper-800">
                <time :datetime="isoDate(p.date)">{{ shortDate(p.date) }}</time>
                <span class="text-paper-600"> · {{ splitVenue(p.venue).city }}</span>
              </li>
            </ul>
          </div>
          <dl v-else class="mb-7">
            <dd class="text-base text-paper-800">{{ longDate(next.date) }} · {{ timeOf(next.date) }}</dd>
            <dd class="mt-3 text-base text-paper-800">
              {{ leadVenue.name }}<br v-if="leadVenue.city" /><span class="text-paper-600">{{ leadVenue.city }}</span>
            </dd>
          </dl>
          <div><TicketButton :url="nextTicketUrl" :provider="nextTicketProvider" :concert-title="next.title" size="lg" /></div>
        </div>
      </section>

      <!-- Season over, banners: the closing letter takes the lead's place -->
      <section v-else-if="option === 'banners'" class="mb-10 grid gap-8 border border-paper-900 p-6 sm:p-8 lg:grid-cols-[1fr_1.4fr] lg:gap-14 lg:p-12">
        <div>
          <span class="kws-eyebrow kws-eyebrow--ink mb-4 block">{{ seasonLabel }} season</span>
          <h2 class="font-serif text-4xl font-normal text-paper-900">A letter from Jason Doell</h2>
          <p class="mt-3 text-base text-paper-600">Executive Director</p>
        </div>
        <div class="max-w-[60ch] space-y-4 text-lg text-paper-700">
          <p>{{ LOREM }}</p>
          <p>Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.</p>
          <p>Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.</p>
        </div>
      </section>

      <!-- Season over (season and list): takes the lead's place -->
      <section v-else class="mb-10 grid gap-8 border border-paper-900 p-6 sm:p-8 lg:grid-cols-[1.1fr_1fr] lg:items-end lg:p-12">
        <div>
          <span class="kws-eyebrow kws-eyebrow--ink mb-4 block">{{ seasonLabel }} season</span>
          <h2 class="font-serif text-4xl font-normal text-paper-900">Thank you for a wonderful season</h2>
        </div>
        <div>
          <p class="mb-7 max-w-[46ch] text-lg text-paper-600">The {{ seasonStart + 1 }}/{{ String(seasonStart + 2).slice(-2) }} season will be announced here. Join the newsletter to hear about it first.</p>
          <div class="flex flex-wrap gap-4">
            <a :href="newsletterUrl" class="inline-flex min-h-13 items-center border-2 border-paper-900 bg-paper-900 px-7 py-3 font-semibold text-paper-50 no-underline">Join the newsletter</a>
            <NuxtLink :to="pastLink" class="inline-flex min-h-13 items-center border-2 border-paper-900 px-7 py-3 font-semibold text-paper-900 no-underline">Past concerts</NuxtLink>
          </div>
        </div>
      </section>

      <!-- SEASON: the whole season stays, performed concerts after -->
      <template v-if="option === 'season'">
        <nav class="-mx-6 mb-10 border-y border-paper-300 bg-paper-50 px-6 py-3 lg:-mx-10 lg:px-10">
          <ul class="flex flex-wrap gap-x-6 gap-y-2">
            <li v-for="g in groupedSeason" :key="g.series" ><a :href="`#${seriesId(g.series)}`" class="text-base font-medium text-paper-700 no-underline hover:underline">{{ g.series }}</a></li>
            <li v-if="lceUpcoming.length"><a href="#community" class="text-base font-medium text-paper-700 no-underline hover:underline">Community</a></li>
            <li><NuxtLink :to="pastLink" class="text-base font-medium text-paper-700 no-underline hover:underline">Past concerts</NuxtLink></li>
          </ul>
        </nav>
        <div class="space-y-12 lg:space-y-16">
          <section v-for="g in groupedSeason" :id="seriesId(g.series)" :key="g.series">
            <div class="mb-6 flex flex-col gap-1 border-b-2 border-paper-900 pb-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
              <h2 class="kws-title-sm">{{ g.series }}</h2>
              <span class="kws-eyebrow sm:whitespace-nowrap">{{ groupLabel(g.concerts) }}</span>
            </div>
            <div class="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
              <template v-for="c in g.concerts" :key="c.path">
                <SketchPlayedCard v-if="isPast(c)" :title="c.title" :date="c.date" :series="c.series" :poster="c.poster?.src" :slug="c.path" />
                <ConcertCard v-else v-bind="cardProps(c)" :featured="c.path === nextPath" />
              </template>
            </div>
          </section>
        </div>
        <div class="h-14" />
      </template>

      <!-- BANNERS: concerts first, standing panels fill the rest -->
      <section v-else-if="option === 'banners'" class="pb-16">
        <div v-if="rest.length" class="mb-6 flex flex-col gap-1 border-b-2 border-paper-900 pb-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
          <h2 class="font-sans text-2xl font-bold text-paper-900">Still to come this season</h2>
          <span class="kws-eyebrow sm:whitespace-nowrap">{{ numberWord(rest.length) }} concert{{ rest.length === 1 ? "" : "s" }}</span>
        </div>
        <div class="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          <ConcertCard v-for="c in rest" :key="c.path" v-bind="cardProps(c)" />
          <SketchPanel v-for="p in panels" :key="p.title" v-bind="p" />
        </div>
      </section>

      <!-- LIST: short list plus standing sections -->
      <template v-else-if="option === 'list'">
        <section v-if="rest.length" class="pb-14">
          <div class="mb-2 flex flex-col gap-1 border-b-2 border-paper-900 pb-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
            <h2 class="font-sans text-2xl font-bold text-paper-900">Still to come this season</h2>
            <span class="kws-eyebrow sm:whitespace-nowrap">{{ numberWord(rest.length) }} concert{{ rest.length === 1 ? "" : "s" }}</span>
          </div>
          <ul class="divide-y divide-paper-300">
            <li v-for="c in rest" :key="c.path" class="grid gap-x-8 gap-y-4 py-6 md:grid-cols-[15rem_1fr_auto] md:items-center">
              <NuxtImg v-if="c.poster" :src="c.poster.src" :alt="`Poster for ${c.title}`" width="600" class="block aspect-[1512/907] w-full border border-paper-300" />
              <div>
                <p class="text-base font-medium text-paper-800">{{ shortDate((showsLeft(c)[0] ?? c).date) }}</p>
                <p class="text-base text-paper-600">{{ c.series }}<template v-if="showsLeft(c).length"> · {{ showsLeft(c).length }} performance{{ showsLeft(c).length === 1 ? "" : "s" }}</template></p>
                <h3 class="font-serif italic uppercase text-xl font-bold leading-[1.15] text-paper-900">{{ c.title }}</h3>
                <p class="mt-1 text-base text-paper-700">{{ c.performances?.length ? cities(c) : splitVenue(c.venue).name }}</p>
              </div>
              <TicketButton :url="c.ticketUrl ?? showsLeft(c)[0]?.ticketUrl" :provider="c.ticketProvider ?? showsLeft(c)[0]?.ticketProvider" :concert-title="c.title" />
            </li>
          </ul>
        </section>
      </template>
    </div>

    <!-- LIST, continued: full-bleed standing sections -->
    <template v-if="option === 'list'">
      <section class="border-y border-paper-300 bg-paper-100">
        <div class="mx-auto grid max-w-shell gap-10 px-6 py-14 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:px-10">
          <NuxtImg src="/images/orchestra/kws-ensemble.jpg" alt="The KWS on stage" width="1200" class="aspect-[16/9] w-full border border-paper-300 object-cover" />
          <div>
            <p class="kws-eyebrow mb-3">The orchestra</p>
            <h2 class="mb-4 font-sans text-2xl font-bold text-paper-900">Meet the musicians of the KWS</h2>
            <p class="mb-6 max-w-[46ch] text-lg text-paper-700">The players behind every concert, section by section.</p>
            <NuxtLink to="/about/orchestra" class="text-base font-semibold text-paper-900 underline">Meet the orchestra</NuxtLink>
          </div>
        </div>
      </section>
      <section v-if="lastPerformed" class="mx-auto max-w-shell px-6 py-14 lg:px-10">
        <div class="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <p class="kws-eyebrow mb-3">Last time on stage</p>
            <h2 class="kws-title-sm mb-4">{{ lastPerformed.title }}</h2>
            <p class="mb-6 max-w-[46ch] text-lg text-paper-700">{{ lastPerformed.description }}</p>
            <div class="flex flex-wrap gap-x-8 gap-y-3">
              <NuxtLink :to="lastPerformed.path" class="text-base font-semibold text-paper-900 underline">Programme and artists</NuxtLink>
              <NuxtLink :to="pastLink" class="text-base font-semibold text-paper-900 underline">All past concerts</NuxtLink>
            </div>
          </div>
          <NuxtImg v-if="lastPerformed.poster" :src="lastPerformed.poster.src" :alt="`Poster for ${lastPerformed.title}`" width="1512" class="block aspect-[1512/907] w-full border border-paper-300" />
        </div>
      </section>
    </template>

    <!-- Community events: every option, so the page has something to show
         when few concerts remain. -->
    <section v-if="lceUpcoming.length" id="community" class="border-y border-paper-300 bg-paper-100">
      <div class="mx-auto max-w-shell px-6 py-12 lg:px-10 lg:py-16">
        <div class="mb-8 flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
          <h2 class="font-sans text-2xl font-bold text-paper-900">Learning &amp; community engagement</h2>
          <NuxtLink to="/community" class="text-base font-semibold text-paper-900 underline">See all community events</NuxtLink>
        </div>
        <ul class="max-w-4xl divide-y divide-paper-300 border-y border-paper-300">
          <li v-for="event in lceUpcoming" :key="event.id" class="py-5 sm:flex sm:gap-8">
            <p class="text-base font-medium text-paper-600 sm:w-52 sm:shrink-0">{{ longDate(eventDateTime(event)) }}</p>
            <div class="mt-1 min-w-0 sm:mt-0">
              <h3 class="font-sans text-xl font-bold leading-[1.15] text-paper-900"><a v-if="event.linkUrl" :href="event.linkUrl" target="_blank" rel="noopener noreferrer" class="no-underline hover:underline">{{ event.title }}</a><template v-else>{{ event.title }}</template></h3>
              <p class="mt-1 text-base text-paper-800">{{ event.location }}</p>
            </div>
          </li>
        </ul>
      </div>
    </section>

    <div v-if="option === 'season'" class="mx-auto max-w-shell px-6 lg:px-10">
      <div class="my-12 flex flex-col gap-3 border-y border-paper-300 py-6 sm:flex-row sm:items-baseline sm:justify-between">
        <p class="text-lg text-paper-800">Looking for an earlier concert?</p>
        <NuxtLink :to="pastLink" class="text-base font-semibold text-paper-900 underline">Browse past concerts by season</NuxtLink>
      </div>
    </div>

    <SketchCtaBand v-if="option !== 'banners'" />
  </div>
</template>
