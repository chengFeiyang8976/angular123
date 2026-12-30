import { describe, expect, it } from 'vitest'
import { flattenEngineScenes } from './sceneOptions'
import type { HtSceneNode } from './htEngine3d'

describe('flattenEngineScenes', () => {
  it('keeps engine scene ids and flattens nested children with readable labels', () => {
    const scenes: HtSceneNode[] = [
      { name: '室外', map: 0, child: [] },
      {
        name: '主楼',
        map: 1723869108602,
        child: [
          { name: '二层', map: 1, child: [] },
          { name: '三层', map: 2 },
        ],
      },
    ]

    expect(flattenEngineScenes(scenes)).toEqual([
      { id: 0, label: '室外' },
      { id: 1723869108602, label: '主楼' },
      { id: 1, label: '主楼 / 二层' },
      { id: 2, label: '主楼 / 三层' },
    ])
  })

  it('supports deeper trees and empty input', () => {
    const scenes: HtSceneNode[] = [
      {
        name: 'A',
        map: 'a',
        child: [{ name: 'B', map: 'b', child: [{ name: 'C', map: 'c' }] }],
      },
    ]
    expect(flattenEngineScenes(scenes)).toEqual([
      { id: 'a', label: 'A' },
      { id: 'b', label: 'A / B' },
      { id: 'c', label: 'A / B / C' },
    ])
    expect(flattenEngineScenes([])).toEqual([])
  })
})
