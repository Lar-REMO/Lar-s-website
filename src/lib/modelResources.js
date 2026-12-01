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
