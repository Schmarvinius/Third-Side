const rgbToHex = (red: number, green: number, blue: number) =>
  `#${[red, green, blue].map((value) => value.toString(16).padStart(2, '0')).join('')}`

export async function extractPalette(src: string): Promise<string[]> {
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.src = src
  await image.decode()

  const size = 80
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) return []
  context.drawImage(image, 0, 0, size, size)
  const pixels = context.getImageData(0, 0, size, size).data
  const buckets = new Map<string, number>()

  for (let index = 0; index < pixels.length; index += 16) {
    const [red, green, blue, alpha] = pixels.slice(index, index + 4)
    if (alpha < 180) continue
    const key = `${Math.round(red / 32) * 32},${Math.round(green / 32) * 32},${Math.round(blue / 32) * 32}`
    buckets.set(key, (buckets.get(key) || 0) + 1)
  }

  return [...buckets.entries()]
    .sort((a, b) => b[1] - a[1])
    .filter(([key], index, all) => {
      const [red, green, blue] = key.split(',').map(Number)
      return all.slice(0, index).every(([previous]) => {
        const [priorRed, priorGreen, priorBlue] = previous.split(',').map(Number)
        return Math.hypot(red - priorRed, green - priorGreen, blue - priorBlue) > 62
      })
    })
    .slice(0, 5)
    .map(([key]) => {
      const [red, green, blue] = key.split(',').map(Number)
      return rgbToHex(red, green, blue)
    })
}
