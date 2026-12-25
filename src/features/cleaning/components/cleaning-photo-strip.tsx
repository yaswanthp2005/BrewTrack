import { useEffect, useState } from 'react'

import { getCleaningPhotoSignedUrl } from '@/features/cleaning/api/cleaning-api'
import { cn } from '@/lib/utils'

type PhotoRef = {
  id: string
  file_path: string
  file_name: string
}

export function CleaningPhotoStrip({
  photos,
  className,
}: {
  photos: PhotoRef[]
  className?: string
}) {
  if (photos.length === 0) {
    return null
  }

  return (
    <ul className={cn('flex gap-2 overflow-x-auto pb-1', className)}>
      {photos.map((photo) => (
        <li key={photo.id} className="shrink-0">
          <CleaningPhotoThumb path={photo.file_path} alt={photo.file_name} />
        </li>
      ))}
    </ul>
  )
}

function CleaningPhotoThumb({ path, alt }: { path: string; alt: string }) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    void getCleaningPhotoSignedUrl(path).then((signed) => {
      if (!cancelled) setUrl(signed)
    })
    return () => {
      cancelled = true
    }
  }, [path])

  if (!url) {
    return (
      <div className="bg-muted size-16 animate-pulse rounded-md" aria-hidden />
    )
  }

  return (
    <a href={url} target="_blank" rel="noreferrer" className="block">
      <img
        src={url}
        alt={alt}
        className="size-16 rounded-md object-cover ring-1 ring-black/10"
        loading="lazy"
      />
    </a>
  )
}