// Resizing the largest illustrations can block the main thread even when
// createImageBitmap returns a promise. Transfer the result without copying it.
self.onmessage = async ({data: {blob, width, height}}) => {
  try {
    const bitmap = await createImageBitmap(blob, {
      resizeWidth: width, resizeHeight: height, resizeQuality: 'high',
    })
    self.postMessage(bitmap, [bitmap])
  } catch {
    self.postMessage(null)
  }
}
