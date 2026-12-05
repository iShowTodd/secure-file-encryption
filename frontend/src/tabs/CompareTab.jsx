import { useState } from 'react'
import { compareFile, validateFile } from '../api/cryptoApi.js'
import Alert from '../components/Alert.jsx'
import FileInput from '../components/FileInput.jsx'
import PasswordInput from '../components/PasswordInput.jsx'
import Spinner from '../components/Spinner.jsx'

function CompareTab() {
  const [file, setFile] = useState(null)
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setResult(null)

    const fileError = validateFile(file)
    if (fileError) {
      setError(fileError)
      return
    }

    if (!password.trim()) {
      setError('Please enter a password.')
      return
    }

    setLoading(true)
    try {
      const data = await compareFile(file, password)
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const aesEncryptFaster =
    result && result.aes.encryptTimeMs < result.des.encryptTimeMs
  const desEncryptFaster =
    result && result.des.encryptTimeMs < result.aes.encryptTimeMs
  const aesDecryptFaster =
    result && result.aes.decryptTimeMs < result.des.decryptTimeMs
  const desDecryptFaster =
    result && result.des.decryptTimeMs < result.aes.decryptTimeMs

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <FileInput label="File to compare" file={file} onChange={setFile} />

        <PasswordInput
          label="Password"
          value={password}
          onChange={setPassword}
        />

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading && <Spinner />}
          <span>Compare AES and DES</span>
        </button>

        <Alert type="error" message={error} />
      </form>

      {result && (
        <div className="space-y-3 pt-2">
          <p className="text-sm text-gray-700">
            Original file size:{' '}
            <span className="font-semibold">
              {result.originalSizeBytes.toLocaleString()} bytes
            </span>
          </p>

          <div className="overflow-x-auto rounded border border-gray-200">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-gray-50 text-gray-700">
                <tr>
                  <th className="border-b border-gray-200 px-2.5 py-2 font-semibold sm:px-3">
                    Metric
                  </th>
                  <th className="border-b border-gray-200 px-2.5 py-2 font-semibold sm:px-3">
                    AES
                  </th>
                  <th className="border-b border-gray-200 px-2.5 py-2 font-semibold sm:px-3">
                    DES
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                <tr>
                  <td className="px-2.5 py-2 text-gray-700 sm:px-3">Encrypt time (ms)</td>
                  <td
                    className={`px-2.5 py-2 sm:px-3 ${aesEncryptFaster ? 'bg-green-50 font-semibold text-green-700' : 'text-gray-900'}`}
                  >
                    {result.aes.encryptTimeMs.toFixed(2)}
                  </td>
                  <td
                    className={`px-2.5 py-2 sm:px-3 ${desEncryptFaster ? 'bg-green-50 font-semibold text-green-700' : 'text-gray-900'}`}
                  >
                    {result.des.encryptTimeMs.toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td className="px-2.5 py-2 text-gray-700 sm:px-3">Decrypt time (ms)</td>
                  <td
                    className={`px-2.5 py-2 sm:px-3 ${aesDecryptFaster ? 'bg-green-50 font-semibold text-green-700' : 'text-gray-900'}`}
                  >
                    {result.aes.decryptTimeMs.toFixed(2)}
                  </td>
                  <td
                    className={`px-2.5 py-2 sm:px-3 ${desDecryptFaster ? 'bg-green-50 font-semibold text-green-700' : 'text-gray-900'}`}
                  >
                    {result.des.decryptTimeMs.toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td className="px-2.5 py-2 text-gray-700 sm:px-3">
                    Encrypted size (bytes)
                  </td>
                  <td className="px-2.5 py-2 text-gray-900 sm:px-3">
                    {result.aes.encryptedSizeBytes.toLocaleString()}
                  </td>
                  <td className="px-2.5 py-2 text-gray-900 sm:px-3">
                    {result.des.encryptedSizeBytes.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="px-2.5 py-2 text-gray-700 sm:px-3">Key size (bits)</td>
                  <td className="px-2.5 py-2 text-gray-900 sm:px-3">
                    {result.aes.keySizeBits}
                  </td>
                  <td className="px-2.5 py-2 text-gray-900 sm:px-3">
                    {result.des.keySizeBits}
                  </td>
                </tr>
                <tr>
                  <td className="px-2.5 py-2 text-gray-700 sm:px-3">Integrity check</td>
                  <td className="px-2.5 py-2 text-gray-900 sm:px-3">
                    {result.aes.integrityOk ? 'OK' : 'FAILED'}
                  </td>
                  <td className="px-2.5 py-2 text-gray-900 sm:px-3">
                    {result.des.integrityOk ? 'OK' : 'FAILED'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="text-xs text-gray-600">
            DES has only 56 effective key bits, so AES is preferred.
          </p>
        </div>
      )}
    </div>
  )
}

export default CompareTab
