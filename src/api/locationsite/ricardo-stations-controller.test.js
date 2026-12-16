import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ricardoStationsController } from './ricardo-stations-controller.js'
import { HTTP_OK } from '../pollutants/helpers/common/constants.js'

describe('ricardoStationsController', () => {
  let mockRequest
  let mockH
  let mockToArray
  let mockFind
  let mockCollection

  beforeEach(() => {
    vi.clearAllMocks()

    mockToArray = vi.fn()
    mockFind = vi.fn(() => ({ toArray: mockToArray }))
    mockCollection = vi.fn(() => ({ find: mockFind }))

    mockRequest = {
      db: {
        collection: mockCollection
      }
    }

    mockH = {
      response: vi.fn().mockImplementation(() => ({
        code: mockH.code
      })),
      code: vi.fn().mockReturnThis()
    }
  })

  it('returns 200 with ricardo station cache when available', async () => {
    mockToArray.mockResolvedValue([
      { ricardo: { siteId: 'UKA00137', siteName: 'Aston Hill' } },
      { ricardo: { siteId: 'UKA00001', siteName: 'Another Station' } }
    ])

    await ricardoStationsController.handler(mockRequest, mockH)

    expect(mockCollection).toHaveBeenCalledWith('monitoringStations')
    expect(mockFind).toHaveBeenCalledWith(
      {},
      { projection: { _id: 0, ricardo: 1 } }
    )
    expect(mockH.response).toHaveBeenCalledWith({
      message: 'Ricardo station cache (2 stations)',
      stations: [
        { siteId: 'UKA00137', siteName: 'Aston Hill' },
        { siteId: 'UKA00001', siteName: 'Another Station' }
      ]
    })
    expect(mockH.code).toHaveBeenCalledWith(HTTP_OK)
  })

  it('filters out records without ricardo and returns empty message when none', async () => {
    mockToArray.mockResolvedValue([{ noRicardo: true }, { ricardo: null }])

    await ricardoStationsController.handler(mockRequest, mockH)

    expect(mockH.response).toHaveBeenCalledWith({
      message: 'No Ricardo station cache available.',
      stations: []
    })
    expect(mockH.code).toHaveBeenCalledWith(HTTP_OK)
  })
})
