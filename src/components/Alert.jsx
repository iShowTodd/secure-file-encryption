function Alert({ type, message }) {
  if (!message) {
    return null
  }

  const styles =
    type === 'success'
      ? 'border-green-200 bg-green-50 text-green-800'
      : 'border-red-200 bg-red-50 text-red-800'

  return (
    <div
      role="alert"
      className={`break-words rounded border px-4 py-3 text-sm ${styles}`}
    >
      {message}
    </div>
  )
}

export default Alert
