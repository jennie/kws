// Sketch only: Misha's concert posters (1512x907), keyed by concert slug.
// A poster carries the title, date and venue in the artwork, so it is always
// shown whole and never cropped. Concerts without one fall back to the photo.
const POSTERS = new Set([
  'solace',
  'folk-dances',
  'the-journey-home',
  'yuletide-pops',
  'opera-pops',
  'moving-pictures',
  'how-suite-it-is',
  'the-gull-the-raccoon-and-the-last-maple',
])

export function posterFor(path?: string) {
  const slug = path?.split('/').filter(Boolean).pop()
  return slug && POSTERS.has(slug) ? `/images/posters/${slug}.jpg` : undefined
}
