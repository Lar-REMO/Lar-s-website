// A load owns its decoded images, including textures later removed by presets.
// Keep this inventory before modifying materials; current scene traversal alone
// cannot find those detached textures at teardown.
export function ownModelResources(root) {
  const geometries = new Set(), materials = new Set(), textures = new Set(), images = new Set()
  let disposed = false
  function collect(object) {
    object?.traverse(node => {
      if (node.geometry) geometries.add(node.geometry)
      for (const material of [].concat(node.material || [])) {
        materials.add(material)
        for (const value of Object.values(material)) if (value?.isTexture) {
          textures.add(value)
          for (const image of [].concat(value.image || [])) if (typeof image?.close === 'function') images.add(image)
        }
      }
    })
  }
  collect(root)
  return { dispose(currentRoot = root) {
    if (disposed) return
    disposed = true
    collect(currentRoot)
    geometries.forEach(value => value.dispose())
    textures.forEach(value => value.dispose())
    materials.forEach(value => value.dispose())
    images.forEach(value => value.close())
    geometries.clear(); textures.clear(); materials.clear(); images.clear()
  } }
}

// compileAsync prepares shaders, but the first draw would still upload every map.
// Only prepare maps retained by the final visible materials.
export async function prepareModelTextures(renderer, root, signal) {
  const maps = new Set()
  root.traverseVisible(node => {
    for (const material of [].concat(node.material || [])) {
      if (!material.visible) continue
      for (const map of Object.values(material)) {
        if (map?.isTexture && map.image && !map.isRenderTargetTexture) maps.add(map)
      }
    }
  })
  let start = performance.now()
  for (const map of maps) {
    if (signal.aborted) return
    renderer.initTexture(map)
    if (performance.now() - start >= 10) {
      await new Promise(resolve => requestAnimationFrame(resolve))
      start = performance.now()
    }
  }
}
