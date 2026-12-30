import { describe, expect, it } from 'vitest'
import { normalizeRuntimeConfig } from './runtime'

describe('normalizeRuntimeConfig', () => {
  it('normalizes the new runtime config shape', () => {
    const config = normalizeRuntimeConfig(
      {
        schemaVersion: 2,
        title: '测试定位系统',
        version: '1.2.3',
        locale: 'zh-CN',
        useMock: false,
        appBaseUrl: 'https://lbs.example/',
        remoteServiceBaseUrl: 'https://api.example/',
        lightServiceBaseUrl: 'https://light.example/',
        videoServiceBaseUrl: 'video.example:10006/',
        requestTimeoutMs: 5000,
        features: {
          enable3D: true,
          enableHeartRate: true,
          enableSeasonSetting: false,
          enableControlAuthority: true,
        },
      },
      true,
    )

    expect(config.schemaVersion).toBe(2)
    expect(config.title).toBe('测试定位系统')
    expect(config.useMock).toBe(false)
    expect(config.remoteServiceBaseUrl).toBe('https://api.example')
    expect(config.lightServiceBaseUrl).toBe('https://light.example')
    expect(config.videoServiceBaseUrl).toBe('video.example:10006')
    expect(config.requestTimeoutMs).toBe(5000)
    expect(config.features).toEqual({
      enable3D: true,
      enableHeartRate: true,
      enableSeasonSetting: false,
      enableControlAuthority: true,
    })
  })

  it('accepts legacy appconfig flags while ignoring legacy auth bypass keys', () => {
    const config = normalizeRuntimeConfig(
      {
        appTitle: '旧配置标题',
        HKCameraUrl: 'http://camera.example/cn/',
        IsIframe: true,
        appAutoLoginConifg: true,
        Is3DDisplay: true,
        IsOpenHeatRate: true,
        IsOpenSeasonSetting: true,
      },
      true,
    )

    expect(config.title).toBe('旧配置标题')
    expect(config.useMock).toBe(true)
    expect(config.hkCameraUrl).toBe('http://camera.example/cn')
    expect(config.features.enable3D).toBe(true)
    expect(config.features.enableHeartRate).toBe(true)
    expect(config.features.enableControlAuthority).toBe(false)
    expect('IsIframe' in config).toBe(false)
    expect('isIframe' in config).toBe(false)
  })

  it('trims a root base URL to an empty same-origin prefix', () => {
    const config = normalizeRuntimeConfig({ appBaseUrl: '/', remoteServiceBaseUrl: '/' }, false)
    expect(config.appBaseUrl).toBe('')
    expect(config.remoteServiceBaseUrl).toBe('')
    expect(config.useMock).toBe(false)
    expect(config.title).toBe('人员定位系统')
  })

  it('rejects an invalid requestTimeoutMs', () => {
    expect(() => normalizeRuntimeConfig({ requestTimeoutMs: 0 }, false)).toThrow()
  })
})
