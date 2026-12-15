import {
  type ChangeEvent,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import styles from '@/components/molecules/file-input/file-input.module.css'
import { useComposedRef } from '@/lib/compose-refs'
import { cx } from '@/lib/cx'

export interface FileInputProps {
  accept?: string
  className?: string
  defaultValue?: File[]
  description?: ReactNode
  disabled?: boolean
  error?: ReactNode
  id?: string
  label: string
  multiple?: boolean
  name?: string
  onChange?: (files: File[]) => void
  promptLabel?: (state: { hasFiles: boolean; multiple: boolean }) => string
  removeLabel?: (fileName: string) => string
  required?: boolean
  value?: File[]
}

function defaultPromptLabel({
  hasFiles,
  multiple,
}: {
  hasFiles: boolean
  multiple: boolean
}): string {
  if (hasFiles) {
    return multiple ? 'Añadir más archivos' : 'Cambiar archivo'
  }
  return multiple ? 'Selecciona uno o varios archivos' : 'Selecciona un archivo'
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function sameFile(left: File, right: File): boolean {
  return (
    left.name === right.name &&
    left.size === right.size &&
    left.lastModified === right.lastModified &&
    left.type === right.type
  )
}

function UploadIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M12 16V4m0 0L8 8m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
    </svg>
  )
}

export const FileInput = forwardRef<HTMLInputElement, FileInputProps>(
  function FileInput(
    {
      accept,
      className,
      defaultValue = [],
      description,
      disabled = false,
      error,
      id,
      label,
      multiple = false,
      name,
      onChange,
      promptLabel = defaultPromptLabel,
      removeLabel = (fileName) => `Quitar ${fileName}`,
      required = false,
      value: controlledValue,
    },
    ref,
  ) {
    const generatedId = useId()
    const inputId = id ?? generatedId
    const descriptionId = useId()
    const errorId = useId()
    const [internalFiles, setInternalFiles] = useState<File[]>(defaultValue)
    const controlled = controlledValue !== undefined
    const files = controlled ? controlledValue : internalFiles
    const inputRef = useRef<HTMLInputElement | null>(null)
    const inputNodeRef = useComposedRef(inputRef, ref)

    useEffect(() => {
      const input = inputRef.current
      if (input === null || typeof DataTransfer === 'undefined') {
        return
      }
      if (files.length === 0) {
        input.value = ''
        return
      }
      const transfer = new DataTransfer()
      for (const file of files) {
        transfer.items.add(file)
      }
      input.files = transfer.files
    }, [files])

    const updateFiles = (next: File[]) => {
      if (!controlled) {
        setInternalFiles(next)
      }
      onChange?.(next)
    }

    const addFiles = (selected: File[]) => {
      if (selected.length === 0) {
        return
      }
      if (!multiple) {
        updateFiles(selected.slice(0, 1))
        return
      }
      const next = [...files]
      for (const file of selected) {
        if (!next.some((existing) => sameFile(existing, file))) {
          next.push(file)
        }
      }
      updateFiles(next)
    }

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
      addFiles(Array.from(event.currentTarget.files ?? []))
      event.currentTarget.value = ''
    }

    const removeFile = (index: number) => {
      updateFiles(files.filter((_, fileIndex) => fileIndex !== index))
    }

    const prompt = promptLabel({
      hasFiles: files.length > 0,
      multiple,
    })

    const describedBy =
      [description ? descriptionId : null, error ? errorId : null]
        .filter(Boolean)
        .join(' ') || undefined

    return (
      <div className={cx(styles.root, className)}>
        <label className={styles.label} htmlFor={inputId}>
          {label}
          {required ? (
            <span aria-hidden="true" className={styles.required}>
              *
            </span>
          ) : null}
        </label>
        {description ? (
          <p className={styles.description} id={descriptionId}>
            {description}
          </p>
        ) : null}

        <div
          className={styles.control}
          data-disabled={disabled ? 'true' : undefined}
          data-invalid={error ? 'true' : undefined}
        >
          <input
            accept={accept}
            aria-describedby={describedBy}
            aria-invalid={error ? true : undefined}
            className={styles.input}
            disabled={disabled}
            id={inputId}
            multiple={multiple}
            name={name}
            onChange={handleChange}
            ref={inputNodeRef}
            required={required}
            type="file"
          />
          <span className={styles.prompt}>
            <span className={styles.icon}>
              <UploadIcon />
            </span>
            <span className={styles.promptText}>{prompt}</span>
          </span>
        </div>

        {files.length > 0 ? (
          <ul className={styles.files}>
            {files.map((file, index) => (
              <li
                className={styles.file}
                key={`${file.name}-${file.size}-${file.lastModified}-${file.type}`}
              >
                <span className={styles.fileName}>{file.name}</span>
                <span className={styles.fileMeta}>
                  {formatBytes(file.size)}
                </span>
                <button
                  aria-label={removeLabel(file.name)}
                  className={styles.remove}
                  disabled={disabled}
                  onClick={() => removeFile(index)}
                  type="button"
                >
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {error ? (
          <p className={styles.error} id={errorId}>
            {error}
          </p>
        ) : null}
      </div>
    )
  },
)
