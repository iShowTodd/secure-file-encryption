import { useState } from 'react'
import { decryptFile, validateFile } from '../api/cryptoApi.js'
import Alert from '../components/Alert.jsx'
import FileInput from '../components/FileInput.jsx'
import PasswordInput from '../components/PasswordInput.jsx'
import Spinner from '../components/Spinner.jsx'
import { downloadBlob } from '../utils/downloadFile.js'

function DecryptTab() {
  const [file, setFile] = useState(null)
  const [password, setPassword] = useState('')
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
      const { blob, fileName } = await decryptFile(file, password)
      downloadBlob(blob, fileName)
      setSuccess(`Decrypted and downloaded ${fileName}.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <FileInput label="Encrypted file" file={file} onChange={setFile} />

      <p className="text-xs text-gray-500">
        The algorithm is detected automatically from the file.
      </p>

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
        <span>Decrypt and download</span>
      </button>

      <Alert type="error" message={error} />
      <Alert type="success" message={success} />
    </form>
  )
}

export default DecryptTab
