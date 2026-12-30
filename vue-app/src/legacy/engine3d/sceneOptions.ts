import type { HtSceneNode } from './htEngine3d'

export interface EngineSceneOption {
  id: number | string
  label: string
}

/**
 * Flattens the scene tree returned by htengine3d into select options while
 * keeping the original engine scene id (`map`) as the option value.
 */
export function flattenEngineScenes(scenes: readonly HtSceneNode[]): EngineSceneOption[] {
  const options: EngineSceneOption[] = []
  const visit = (nodes: readonly HtSceneNode[], prefix = ''): void => {
    for (const node of nodes) {
      const label = prefix ? `${prefix} / ${node.name}` : node.name
      options.push({ id: node.map, label })
      if (node.child?.length) visit(node.child, label)
    }
  }
  visit(scenes)
  return options
}
