import { defineCollection, defineContentConfig, z } from '@nuxt/content'

export default defineContentConfig({
  collections: {
    concerts: defineCollection({
      type: 'page',
      source: 'concerts/*.md',
      schema: z.object({
        title: z.string(),
        date: z.string(),
        venue: z.string(),
        images: z.array(z.object({
          src: z.string(),
          description: z.string().optional(),
          credit: z.string().optional()
        })).min(1),
        description: z.string(),
        // The concert's poster from the KWS design team (1512 x 907). When set,
        // the home page shows it whole, in place of the first photo, on the
        // concert's card and in the lead block. It is never cropped, because
        // the title, date and venue are part of the artwork.
        poster: z.object({
          src: z.string(),
          description: z.string().optional()
        }).optional(),
        // One or two paragraphs about the concert, shown under the hero and
        // above the performers. Separate from `description`, which stays short
        // because it is also the search and social preview text. Paragraphs
        // are split on blank lines.
        longDescription: z.string().optional().editor({
          input: 'textarea',
          label: 'Long description',
          description: 'One or two paragraphs about the concert. Leave a blank line between paragraphs.'
        }),
        ticketUrl: z.string().optional(),
        ticketProvider: z.string().optional(),
        series: z.string().optional(),
        conductor: z.string().optional(),
        artists: z.array(z.object({
          name: z.string(),
          role: z.string()
        })).optional(),
        performances: z.array(z.object({
          date: z.string(),
          venue: z.string(),
          ticketUrl: z.string().optional(),
          ticketProvider: z.string().optional()
        })).optional()
      })
    }),
    lceEvents: defineCollection({
      type: 'data',
      source: 'lce/*.yml',
      schema: z.object({
        title: z.string(),
        // Day and clock time are separate fields: the time is genuinely
        // optional, and folding it into `date` made a blank time and a midnight
        // event the same stored value. Compose them with `eventDateTime`.
        date: z.string(),
        time: z.string().optional(),
        location: z.string(),
        // Optional: the client's own event lists routinely carry a title, a
        // date and a venue and nothing else, and a recurring series would only
        // repeat the same sentence on every entry.
        description: z.string().optional(),
        linkUrl: z.string().optional(),
        image: z.string().optional(),
        imageCredit: z.string().optional()
      })
    }),
    musicians: defineCollection({
      type: 'data',
      source: 'musicians/*.yml',
      schema: z.object({
        name: z.string(),
        section: z.enum(['Strings', 'Woodwinds', 'Brass', 'Percussion', 'Harp & Keyboard']),
        instrument: z.string(),
        chair: z.string().optional(),
        photo: z.string().optional(),
        order: z.number().optional(),
        bio: z.string().optional()
      })
    }),
    jobs: defineCollection({
      type: 'page',
      source: 'about/jobs.md',
      schema: z.object({
        intro: z.string(),
        emptyTitle: z.string(),
        emptyMessage: z.string(),
        aboutOpen: z.string(),
        aboutEmpty: z.string()
      })
    }),
    community: defineCollection({
      type: 'page',
      source: 'community.md',
      schema: z.object({
        emptyMessage: z.string()
      })
    }),
    contact: defineCollection({
      type: 'page',
      source: 'contact.md',
      schema: z.object({
        formIntro: z.string(),
        replyNote: z.string()
      })
    }),
    pages: defineCollection({
      type: 'page',
      source: {
        include: '**/*.md',
        exclude: ['concerts/**', 'about/jobs.md', 'community.md', 'contact.md']
      }
    })
  }
})
