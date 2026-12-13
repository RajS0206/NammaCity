import imageCompression from 'browser-image-compression'
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'

export interface UploadedCompressedImage {
  id: string
  name: string
  originalSize: number
  compressedSize: number
  dataUrl: string
}

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
])
const MAX_IMAGES = 5
const MAX_RAW_SIZE_BYTES = 10 * 1024 * 1024 // 10 MB

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(0)} KB`
  return `${(kb / 1024).toFixed(2)} MB`
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Could not read compressed file.'))
    }
    reader.onerror = () => reject(new Error('File read error.'))
    reader.readAsDataURL(file)
  })
}

export function MultiImageUploader({
  images,
  onChange,
  dropTitle = 'Drag & drop site photographs here',
  primaryBadgeLabel = 'Primary Photo',
}: {
  images: UploadedCompressedImage[]
  onChange: (next: UploadedCompressedImage[]) => void
  dropTitle?: string
  primaryBadgeLabel?: string
}) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isCompressing, setIsCompressing] = useState(false)
  const [compressionProgress, setCompressionProgress] = useState('')
  const [validationMsg, setValidationMsg] = useState('')

  const processFiles = async (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList)
    if (incoming.length === 0) return

    setValidationMsg('')
    const remainingSlots = MAX_IMAGES - images.length
    if (remainingSlots <= 0) {
      setValidationMsg(`Maximum ${MAX_IMAGES} photographs allowed per proposal.`)
      return
    }

    const errors: string[] = []
    const validFiles: File[] = []

    for (const file of incoming) {
      if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
        errors.push(`"${file.name}" skipped (only JPG, JPEG, PNG, or WebP allowed).`)
        continue
      }
      if (file.size > MAX_RAW_SIZE_BYTES) {
        errors.push(`"${file.name}" exceeds the 10 MB limit.`)
        continue
      }
      const isDuplicate =
        images.some((img) => img.name === file.name && img.originalSize === file.size) ||
        validFiles.some((vf) => vf.name === file.name && vf.size === file.size)
      if (isDuplicate) {
        errors.push(`"${file.name}" is already selected.`)
        continue
      }
      if (validFiles.length >= remainingSlots) {
        errors.push(`Only ${MAX_IMAGES} images total can be attached.`)
        break
      }
      validFiles.push(file)
    }

    if (validFiles.length === 0) {
      if (errors.length > 0) setValidationMsg(errors.join(' '))
      return
    }

    setIsCompressing(true)
    const processed: UploadedCompressedImage[] = []

    for (let i = 0; i < validFiles.length; i += 1) {
      const file = validFiles[i]
      setCompressionProgress(
        `Compressing ${i + 1} of ${validFiles.length}: ${file.name}...`,
      )
      try {
        const compressedBlob = await imageCompression(file, {
          maxSizeMB: 0.45,
          maxWidthOrHeight: 1600,
          useWebWorker: true,
          initialQuality: 0.82,
        })
        const dataUrl = await readAsDataUrl(compressedBlob)
        processed.push({
          id: `img-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          originalSize: file.size,
          compressedSize: compressedBlob.size,
          dataUrl,
        })
      } catch {
        // Fallback: compress without WebWorker or read raw file gracefully
        try {
          const fallbackBlob = await imageCompression(file, {
            maxSizeMB: 0.45,
            maxWidthOrHeight: 1600,
            useWebWorker: false,
          })
          const dataUrl = await readAsDataUrl(fallbackBlob)
          processed.push({
            id: `img-${Date.now()}-${i}`,
            name: file.name,
            originalSize: file.size,
            compressedSize: fallbackBlob.size,
            dataUrl,
          })
        } catch {
          errors.push(`Could not compress "${file.name}". Please try another photo.`)
        }
      }
    }

    setIsCompressing(false)
    setCompressionProgress('')
    if (errors.length > 0) {
      setValidationMsg(errors.join(' '))
    }
    if (processed.length > 0) {
      onChange([...images, ...processed])
    }
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    void processFiles(e.dataTransfer.files)
  }

  const removeImage = (id: string) => {
    setValidationMsg('')
    onChange(images.filter((img) => img.id !== id))
  }

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-6 text-center transition ${
          isDragging
            ? 'border-emerald-700 bg-emerald-50/70'
            : 'border-slate-300 bg-slate-50/70 hover:border-emerald-700/60'
        }`}
      >
        <Upload className="mx-auto h-7 w-7 text-emerald-700" />
        <p className="mt-2 text-xs font-bold text-slate-900">
          {dropTitle}
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          JPG, JPEG, PNG, or WebP · Up to {MAX_IMAGES} images (max 10 MB each) · Auto-compressed before upload
        </p>

        <button
          type="button"
          disabled={isCompressing || images.length >= MAX_IMAGES}
          onClick={() => inputRef.current?.click()}
          className="mt-3.5 inline-flex items-center gap-2 rounded-xl bg-emerald-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ImagePlus className="h-4 w-4" />
          Select Photos ({images.length}/{MAX_IMAGES})
        </button>

        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/jpg,image/png,image/webp"
          onChange={(e) => {
            if (e.target.files) void processFiles(e.target.files)
            e.target.value = ''
          }}
          className="hidden"
        />
      </div>

      {isCompressing && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-700" />
          <span>{compressionProgress || 'Compressing photographs...'}</span>
        </div>
      )}

      {validationMsg && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-950">
          {validationMsg}
        </div>
      )}

      {images.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((img, idx) => {
            const savedPct =
              img.originalSize > 0
                ? Math.max(
                    0,
                    Math.round(
                      ((img.originalSize - img.compressedSize) / img.originalSize) * 100,
                    ),
                  )
                : 0
            return (
              <div
                key={img.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <div className="relative h-36 bg-slate-100">
                  <img
                    src={img.dataUrl}
                    alt={img.name}
                    className="h-full w-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute top-2 left-2 rounded-full bg-emerald-900 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
                      {primaryBadgeLabel}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(img.id)}
                    aria-label={`Remove ${img.name}`}
                    className="absolute top-2 right-2 rounded-lg bg-rose-900/90 p-1.5 text-white transition hover:bg-rose-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-1 p-3 text-[11px]">
                  <p className="truncate font-bold text-slate-900" title={img.name}>
                    {img.name}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-slate-500">
                    <span>
                      {formatBytes(img.originalSize)} →{' '}
                      <strong className="text-emerald-800">
                        {formatBytes(img.compressedSize)}
                      </strong>
                    </span>
                    {savedPct > 0 && (
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-900">
                        -{savedPct}%
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
