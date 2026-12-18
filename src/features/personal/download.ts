export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.href = url
  a.download = name
  try {
    a.click()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }
}
