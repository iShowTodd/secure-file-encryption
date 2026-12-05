import { useState } from 'react'
import { encryptFile, validateFile } from '../api/cryptoApi.js'
import Alert from '../components/Alert.jsx'
import FileInput from '../components/FileInput.jsx'
import PasswordInput from '../components/PasswordInput.jsx'
import Spinner from '../components/Spinner.jsx'
import { downloadBlob } from '../utils/downloadFile.js'

function EncryptTab() {
  const [file, setFile] = useState(null)
  const [password, setPassword] = useState('')
  const [algorithm, setAlgorithm] = useState('AES')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')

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
      const { blob, fileName } = await encryptFile(file, password, algorithm)
      downloadBlob(blob, fileName)
      setSuccess(`Encrypted and downloaded ${fileName}.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FileInput label="File to encrypt" file={file} onChange={setFile} />

      <PasswordInput
        label="Password"
        value={password}
        onChange={setPassword}
      />

      <div>
        <label
          htmlFor="encrypt-algorithm"
          className="mb-1 block text-sm font-medium text-gray-700"
        >
          Algorithm
        </label>
        <select
          id="encrypt-algorithm"
          value={algorithm}
          onChange={(e) => setAlgorithm(e.target.value)}
          className="w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none"
        >
          <option value="AES">AES (recommended)</option>
          <option value="DES">DES (weak, for comparison)</option>
        </select>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2 rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading && <Spinner />}
        <span>Encrypt and download</span>
      </button>

      <Alert type="error" message={error} />
      <Alert type="success" message={success} />
    </form>
  )
}

export default EncryptTab
