const BASE_URL = 'https://mayfieldjones.com'

interface SitemapEntry {
  url: string
  lastModified: Date
  changeFrequency: 'yearly' | 'monthly' | 'weekly'
  priority: number
}

function toUrlXml(entry: SitemapEntry): string {
  return `  <url>
    <loc>${entry.url}</loc>
    <lastmod>${entry.lastModified.toISOString()}</lastmod>
    <changefreq>${entry.changeFrequency}</changefreq>
    <priority>${entry.priority.toFixed(1)}</priority>
  </url>`
}

export const GET = () => {
  const now = new Date()

  const staticPages: SitemapEntry[] = [
    { url: BASE_URL, lastModified: now, changeFrequency: 'monthly', priority: 1.0 },
    { url: `${BASE_URL}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE_URL}/dustin`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE_URL}/maker`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE_URL}/games`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE_URL}/contact`, lastModified: now, changeFrequency: 'yearly', priority: 0.5 },
  ]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticPages.map(toUrlXml).join('\n')}
</urlset>
`

  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } })
}
