import { vi, describe, test, expect } from 'vitest'

vi.mock('./custom-stations-controller.js', () => ({
  customStationsController: {
    handler: vi.fn()
  }
}))

const { monitoringStationsCustom } = await import('./custom-stations-index.js')

describe('#monitoringStationsCustom', () => {
  test('Should be a plugin with correct structure', () => {
    expect(monitoringStationsCustom).toBeDefined()
    expect(monitoringStationsCustom.plugin).toBeDefined()
    expect(monitoringStationsCustom.plugin.name).toBe(
      'monitoringStationsCustom'
    )
    expect(typeof monitoringStationsCustom.plugin.register).toBe('function')
  })

  test('Should register route correctly', async () => {
    const mockServer = {
      route: vi.fn()
    }

    await monitoringStationsCustom.plugin.register(mockServer)

    expect(mockServer.route).toHaveBeenCalledWith({
      method: 'GET',
      path: '/monitoringStationsCustom',
      handler: expect.any(Function)
    })
  })
})
