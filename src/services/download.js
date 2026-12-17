import http from './http'
import { filenameFromDisposition, saveBlob } from '@/utils/files'

/**
 * Download a protected file through an authenticated endpoint
 * (no public storage URLs). Uses responseType 'blob' and the server's filename.
 */
export async function downloadFile(url, fallbackName = 'download.pdf') {
  const res = await http.get(url, { responseType: 'blob' })
  const name = filenameFromDisposition(res.headers?.['content-disposition'], fallbackName)
  saveBlob(res.data, name)
  return name
}
