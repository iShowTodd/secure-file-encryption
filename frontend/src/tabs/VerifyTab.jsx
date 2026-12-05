import { useState } from 'react'
import { validateFile, verifyFiles } from '../api/cryptoApi.js'
import Alert from '../components/Alert.jsx'
import FileInput from '../components/FileInput.jsx'
import Spinner from '../components/Spinner.jsx'

function VerifyTab() {
  const [originalFile, setOriginalFile] = useState(null)
  const [decryptedFile, setDecryptedFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setResult(null)

    const origError = validateFile(originalFile)
    if (origError) {
      setError(`Original file: ${origError}`)
      return
    }

    const decError = validateFile(decryptedFile)
    if (decError) {
      setError(`Decrypted file: ${decError}`)
      return
    }

    setLoading(true)
    try {
      const data = await verifyFiles(originalFile, decryptedFile)
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FileInput
          label="Original file"
          file={originalFile}
          onChange={setOriginalFile}
        />

        <FileInput
          label="Decrypted file"
          file={decryptedFile}
          onChange={setDecryptedFile}
        />

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading && <Spinner />}
          <span>Verify</span>
        </button>

        <Alert type="error" message={error} />
      </form>

      {result && (
        <div className="space-y-3 pt-2">
          <div
            className={
              result.isIdentical
                ? 'rounded border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-800'
                : 'rounded border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800'
            }
          >
            {result.isIdentical ? 'Files are identical' : 'Files are different'}
          </div>

          <div className="space-y-2 rounded border border-gray-200 bg-gray-50 p-3 text-xs">
            <div>
              <p className="font-semibold text-gray-700">Original SHA-256</p>
              <p className="mt-0.5 break-all font-mono text-gray-900">
                {result.originalSha256}
              </p>
            </div>
            <div>
              <p className="font-semibold text-gray-700">Decrypted SHA-256</p>
              <p className="mt-0.5 break-all font-mono text-gray-900">
                {result.decryptedSha256}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default VerifyTab
