import { Mail, Github } from 'lucide-react'

export default function SocialIcons() {
  return (
    <div className="flex justify-center space-x-4 mb-4">
      <a
        href="mailto:dustin@mayfieldjones.com"
        target="_blank"
        rel="noopener noreferrer"
        className="social-btn"
      >
        <Mail className="w-6 h-6" />
      </a>
      <a
        href="http://github.com/dmayfieldjones"
        target="_blank"
        rel="noopener noreferrer"
        className="social-btn"
      >
        <Github className="w-6 h-6" />
      </a>
    </div>
  )
}
