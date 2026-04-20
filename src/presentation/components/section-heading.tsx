import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

interface SectionHeadingProps {
  eyebrow?: string
  title: string
  description?: string
  actionLabel?: string
  actionTo?: string
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  actionLabel,
  actionTo,
}: SectionHeadingProps) {
  return (
    <div className="section-heading">
      <div className="section-heading__copy">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h2 className="section-heading__title">{title}</h2>
        {description ? <p className="section-heading__description">{description}</p> : null}
      </div>

      {actionLabel && actionTo ? (
        <Link className="section-heading__action" to={actionTo}>
          <span>{actionLabel}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  )
}
