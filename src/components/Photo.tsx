// Finds photos you drop into src/assets/people/. If one is missing, a tidy placeholder is shown.
const files = import.meta.glob('../assets/people/*.{jpg,jpeg,png,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

function find(name: string): string | undefined {
  const match = Object.keys(files).find((path) => path.split('/').pop()?.replace(/\.[^.]+$/, '') === name)
  return match ? files[match] : undefined
}

type Props = {
  name: string // file name without extension, e.g. "interviewer-behavioral"
  alt?: string // leave empty for purely decorative photos
  className?: string
  position?: string // CSS object-position, e.g. "center 20%" to keep faces in frame
}

export default function Photo({ name, alt = '', className = '', position = 'center 25%' }: Props) {
  const src = find(name)

  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={`object-cover ${className}`}
        style={{ objectPosition: position }}
      />
    )
  }

  return (
    <div
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={`relative overflow-hidden bg-linear-to-br from-emerald-900/70 via-slate-900 to-emerald-950 ${className}`}
    >
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full text-emerald-300/25" preserveAspectRatio="xMidYMax slice">
        <circle cx="50" cy="38" r="17" fill="currentColor" />
        <path d="M14 100c0-22 16-36 36-36s36 14 36 36z" fill="currentColor" />
      </svg>
    </div>
  )
}