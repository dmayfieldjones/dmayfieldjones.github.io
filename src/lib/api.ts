// Post API for Astro (import.meta.glob over src/_posts/*.md)

interface Frontmatter {
  title: string
  date: string | Date
  description?: string
  tags?: string[]
  categories?: string[]
  featured?: boolean
}

interface PostModule {
  frontmatter: Frontmatter
  rawContent: () => string
  default: unknown
}

const postModules = import.meta.glob<PostModule>('/src/_posts/*.md', {
  eager: true,
})

function toIsoDay(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value)
  return date.toISOString().slice(0, 10)
}

function toId(path: string) {
  return path.split('/').pop()!.replace(/\.md$/, '')
}

export interface Post {
  id: string
  title: string
  date: string
  content: string
  tags: string[]
  categories: string[]
  featured?: boolean
  Content: unknown
}

function toPost(path: string, module: PostModule): Post {
  const { frontmatter } = module
  return {
    id: toId(path),
    title: frontmatter.title,
    date: toIsoDay(frontmatter.date),
    content: module.rawContent(),
    tags: frontmatter.tags ?? [],
    categories: frontmatter.categories ?? [],
    featured: frontmatter.featured,
    Content: module.default,
  }
}

export function getAllPosts(): Post[] {
  return Object.entries(postModules)
    .map(([path, module]) => toPost(path, module))
    .sort((a, b) => (a.date > b.date ? -1 : 1))
}

export function getPostById(id: string): Post {
  const path = `/src/_posts/${id}.md`
  const module = postModules[path]
  if (!module) {
    throw new Error(`Post not found: ${id}`)
  }
  return toPost(path, module)
}
