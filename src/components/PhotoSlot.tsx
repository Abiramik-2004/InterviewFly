import { useState } from 'react'

/**
 * Drop a real photo into /public/photos/<name>.jpg and it shows up here.
 * Until the file exists, a tidy glass placeholder is shown instead,
 * so the layout never breaks.
 */
export default function PhotoSlot({
  name,
  alt,
  hint,
  className = '',
}: {
  name: string // e.g. "hero-candidate" -> /photos/hero-candidate.jpg
  alt: string
  hint: string // what kind of photo belongs here
  className?: string
}) {
  const [failed, setFailed] = useState(false)

  return (
    <div className={`photo-frame ${className}`}>
      {failed ? (
        <div className="glass w-full h-full min-h-40 flex flex-col items-center justify-center text-center gap-2 p-6 rounded-none border-0">
          <span className="text-3xl">📷</span>
          <p className="text-sm text-slate-200">{hint}</p>
          <p className="text-xs text-slate-400">
            Save as <code>public/photos/{name}.jpg</code>
          </p>
        </div>
      ) : (
        <img
          src={`/photos/${name}.jpg`}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  )
}
