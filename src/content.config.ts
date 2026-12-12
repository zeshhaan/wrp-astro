import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

// WRP Blog collection
const blog = defineCollection({
	loader: glob({ base: './src/content/blog', pattern: '**/*.{md,mdx}' }),
	schema: z.object({
			title: z.string(),
			description: z.string(),
			pubDate: z.coerce.date(),
			updatedDate: z.coerce.date().optional(),
			heroImage: z.string().optional(),
			cardImage: z.string().optional(),
			socialImage: z.object({ src: z.string(), alt: z.string() }).optional(),
			category: z.enum(['guide', 'news', 'update', 'event', 'listicle']).default('guide'),
			tags: z.array(z.string()).default([]),
			author: z.string().default('WRP Detailing Solutions'),
			readingTime: z.number().optional(),
			featured: z.boolean().default(false),
			// Show the hero photo on the portfolio page too, under the post's
			// first related service. Only for photos of our own work.
			portfolio: z.boolean().default(false),
			lang: z.enum(['en', 'ar']).default('en'),
			relatedServices: z.array(z.enum([
				'ceramic-coating',
				'paint-protection-film',
				'polish',
				'window-film',
				'premium-car-wash',
				'interior-deep-cleaning',
				'leather-upholstery',
				'car-mats',
				'graphene-coating',
			])).default([]),
		}),
});

// WRP Services collection
const services = defineCollection({
	loader: glob({ base: './src/content/services', pattern: '**/*.{md,mdx}' }),
	schema: z.object({
		title: z.string(),
		subtitle: z.string(),
		description: z.string(),
		heroImage: z.string(),
		heroImageAlt: z.string().optional(),
		price: z.number().optional(),
		lang: z.enum(['en', 'ar']).default('en'),
		// SEO/H1 decoupling: metaTitle overrides the <title>, heroTitle overrides
		// the visible hero <h1>. Both optional — fall back to `title` so other
		// service pages are unaffected.
		metaTitle: z.string().optional(),
		heroTitle: z.string().optional(),
		heroDescription: z.string().optional(), // hero sub-line; falls back to `description`
		quickAnswer: z.string().optional(), // custom "Quick answer" body; falls back to auto-generated
		relatedService: z.object({
			slug: z.string(),
			label: z.string(),
		}).optional(),
		// Main description section
		mainHeading: z.string().optional(),
		mainDescription1: z.string().optional(),
		mainDescription2: z.string().optional(),
		mainImage: z.string().optional(),
			mainImageWidths: z.array(z.number()).nonempty().optional(),
		mainImageAlt: z.string().optional(),
		// Icon features (4 features with icons)
		iconFeatures: z.array(z.object({
			icon: z.string(), // lucide icon name
			title: z.string(),
			description: z.string(),
		})).optional(),
		// Pricing display
		startingPrice: z.number().optional(), // "Starting from" price shown on page
		showPackages: z.boolean().default(false), // Show full package breakdown (e.g. car wash)
		// Packages with badges
		packagesHeading: z.string().optional(),
		packagesSubheading: z.string().optional(),
		packages: z.array(z.object({
			name: z.string(),
			// `price` is the headline figure and the one Service schema quotes.
			// Where a service is priced by body type, it is the sedan rate and
			// `priceSuv` carries the larger-vehicle rate.
			price: z.number(),
			priceSuv: z.number().optional(),
			tagline: z.string().optional(), // one-line positioning under the name
			badge: z.string().optional(), // "RECOMMENDED", "BEST VALUE", etc.
			features: z.array(z.string()),
		})).optional(),
		// Side-by-side feature matrix. Package cards say what you get; this says
		// what you give up by going a level down, which is the question people
		// actually have when levels differ by process rather than by quantity.
		// `values` is positional against `columns`; "yes"/"no" render as marks,
		// anything else renders as its own text.
		comparison: z.object({
			heading: z.string().optional(),
			subheading: z.string().optional(),
			featureLabel: z.string().optional(),
			columns: z.array(z.string()),
			rows: z.array(z.object({
				label: z.string(),
				note: z.string().optional(),
				values: z.array(z.string()),
			})),
		}).optional(),
		// Additional content section (service-specific)
		additionalSection: z.object({
			heading: z.string().optional(), // defaults to "Why Choose WRP" in the layout
			subheading: z.string().optional(),
			cards: z.array(z.object({
				title: z.string(),
				description: z.string(),
				solution: z.string().optional(),
				image: z.string().optional(),
				imageAlt: z.string().optional(),
				// Show this card's photo on the portfolio page too (under this service).
				portfolio: z.boolean().default(false),
			})),
		}).optional(),
		// Process steps
		processHeading: z.string().optional(),
		processSubheading: z.string().optional(),
		process: z.array(z.object({
			step: z.number(),
			title: z.string(),
			description: z.string(),
		})).optional(),
		// Benefits (if additional section isn't used)
		benefitsHeading: z.string().optional(), // overrides the default "Why Choose This Service?" heading
		benefits: z.array(z.object({
			title: z.string(),
			description: z.string(),
		})).optional(),
		// "Real-time work we did" — gallery of actual jobs (optional)
		realTimeWork: z.object({
			heading: z.string(),
			subheading: z.string().optional(),
			items: z.array(z.object({
				image: z.string(), // base path without extension if using responsive variants
				focusY: z.number().min(0).max(100).optional(),
				title: z.string().optional(),
				alt: z.string().optional(),
				// Client work, so it is on the portfolio page too (under this
				// service) unless switched off with `portfolio: false`.
				portfolio: z.boolean().default(true),
			})),
		}).optional(),
		// FAQs
		faqs: z.array(z.object({
			question: z.string(),
			answer: z.string(),
		})),
		// Final CTA customization
		ctaHeading: z.string().optional(),
		ctaDescription: z.string().optional(),
	}),
});

// Portfolio collection
const portfolio = defineCollection({
	loader: glob({ base: './src/content/portfolio', pattern: '**/*.{md,mdx}' }),
	schema: z.object({
		title: z.string(),
		subtitle: z.string(),
		lang: z.enum(['en', 'ar']).default('en'),
		vehicle: z.object({
			make: z.string(),
			model: z.string(),
			year: z.number(),
		}),
		services: z.array(z.string()),
		heroImage: z.string(),
		gallery: z.array(z.string()),
		description: z.string(),
		completionDate: z.coerce.date(),
		featured: z.boolean().default(false),
	}),
});

export const collections = { blog, services, portfolio };
