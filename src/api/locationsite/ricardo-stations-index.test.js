import { vi, describe, test, expect } from 'vitest'

vi.mock('./ricardo-stations-controller.js', () => ({
  ricardoStationsController: {
    handler: vi.fn()
  }
}))

const { monitoringStationsRicardo } = await import(
  './ricardo-stations-index.js'
)

describe('#monitoringStationsRicardo', () => {
  test('Should be a plugin with correct structure', () => {
    expect(monitoringStationsRicardo).toBeDefined()
    expect(monitoringStationsRicardo.plugin).toBeDefined()
    expect(monitoringStationsRicardo.plugin.name).toBe(
      'monitoringStationsRicardo'
    )
    expect(typeof monitoringStationsRicardo.plugin.register).toBe('function')
  })

  test('Should register route correctly', async () => {
    const mockServer = {
      route: vi.fn()
    }

    await monitoringStationsRicardo.plugin.register(mockServer)

    expect(mockServer.route).toHaveBeenCalledWith({
      method: 'GET',
      path: '/Sitemetadata',
      handler: expect.any(Function)
    })
  })
})
