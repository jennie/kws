<template>
  <footer class="border-t border-paper-200">
    <div class="mx-auto grid max-w-shell gap-x-12 gap-y-8 px-6 py-12 md:grid-cols-2 lg:grid-cols-[1.4fr_0.6fr_1.5fr] lg:px-10">
      <div class="space-y-2">
        <h2 class="font-bold text-paper-900">Kitchener-Waterloo Symphony</h2>
        <address class="text-base not-italic leading-relaxed text-paper-700">
          c/o Catalyst Commons<br>
          210-137 Glasgow St, Office# 315<br>
          Kitchener, ON<br>
          N2G&nbsp;4X8
        </address>
        <p class="text-base text-paper-700">
          <a href="mailto:info@kwsymphony.com" class="plausible-event-name=Box+office:+Email">info@kwsymphony.com</a>
        </p>
        <p class="text-base text-paper-700">Charitable registration #: <span style="white-space:nowrap">122524713 RR0001</span></p>
      </div>

      <nav class="space-y-2" aria-label="Footer">
        <h2 class="font-bold text-paper-900">Explore</h2>
        <ul class="space-y-1 text-base">
          <li><NuxtLink to="/">Home</NuxtLink></li>
          <li><NuxtLink to="/about">About</NuxtLink></li>
          <li><NuxtLink to="/community">Community</NuxtLink></li>
          <li><NuxtLink to="/donate">Donate</NuxtLink></li>
          <li><NuxtLink to="/contact">Contact</NuxtLink></li>
        </ul>
      </nav>

      <div class="min-w-0 space-y-3 md:col-span-2 md:max-w-md lg:col-span-1 lg:max-w-none">
        <h2 class="font-bold text-paper-900">Newsletter</h2>
        <p class="text-base text-paper-700">
          Subscribe for season announcements and concert reminders.
        </p>
        <NewsletterForm />
      </div>
    </div>
  </footer>
</template>
