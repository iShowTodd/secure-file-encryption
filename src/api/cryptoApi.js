const API_URL = import.meta.env.VITE_API_URL

export const MAX_FILE_MB = 50

export function validateFile(file) {
  if (!file) {
    return 'Please select a file.'
  }
  if (file.size === 0) {
    return 'The selected file is empty.'
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    return `File size exceeds the ${MAX_FILE_MB} MB limit.`
  }
  return ''
}

function extractErrorMessage(data) {
  if (!data || typeof data !== 'object') {
    return 'Something went wrong'
  }
  if (data.detail) {
    return data.detail
  }
  if (data.errors && typeof data.errors === 'object') {
    const firstGroup = Object.values(data.errors)[0]
    if (Array.isArray(firstGroup) && firstGroup.length > 0) {
      return firstGroup[0]
    }
  }
  if (data.title) {
    return data.title
  }
  return 'Something went wrong'
}

async function postForm(path, formData) {
  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      body: formData,
    })
  } catch {
    throw new Error('Cannot reach the server. Is the backend running?')
  }

  if (!response.ok) {
    let data = null
    try {
      data = await response.json()
    } catch {
      data = null
    }
    throw new Error(extractErrorMessage(data))
  }

  return response
}

// Browsers cannot read Content-Disposition across CORS origins, so build download names in the frontend.
export async function encryptFile(file, password, algorithm) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('password', password)
  formData.append('algorithm', algorithm)

  const response = await postForm('/api/crypto/encrypt', formData)
  const blob = await response.blob()
  return { blob, fileName: `${file.name}.enc` }
}

export async function decryptFile(file, password) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('password', password)

  const response = await postForm('/api/crypto/decrypt', formData)
  const blob = await response.blob()
  const fileName = file.name.toLowerCase().endsWith('.enc')
    ? file.name.slice(0, -4) || 'decrypted'
    : `${file.name}.dec`

  return { blob, fileName }
}

export async function compareFile(file, password) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('password', password)

  const response = await postForm('/api/crypto/compare', formData)
  return response.json()
}

export async function verifyFiles(originalFile, decryptedFile) {
  const formData = new FormData()
  formData.append('originalFile', originalFile)
  formData.append('decryptedFile', decryptedFile)

  const response = await postForm('/api/crypto/verify', formData)
  return response.json()
}
