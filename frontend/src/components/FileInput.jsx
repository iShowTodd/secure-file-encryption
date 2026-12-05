function formatSize(bytes) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }
  return `${(bytes / 1024).toFixed(2)} KB`
}

function FileInput({ label, file, onChange }) {
  const inputId = `file-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

  return (
    <div>
      <label
        htmlFor={inputId}
        className="mb-1 block text-sm font-medium text-gray-700"
      >
        {label}
      </label>
      <input
        id={inputId}
        type="file"
        onChange={(e) => onChange(e.target.files?.[0] || null)}
        className="block w-full cursor-pointer rounded border border-gray-300 bg-white text-sm text-gray-700 file:mr-4 file:cursor-pointer file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
      />
      {file && (
        <p
          title={`${file.name} (${formatSize(file.size)})`}
          className="mt-1 truncate text-xs text-gray-500"
        >
          {file.name} ({formatSize(file.size)})
        </p>
      )}
    </div>
  )
}

export default FileInput
