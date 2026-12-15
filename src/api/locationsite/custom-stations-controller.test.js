import { describe, it, expect, vi, beforeEach } from 'vitest'
import { customStationsController } from './custom-stations-controller.js'
import {
  HTTP_OK,
  HTTP_BAD_REQUEST
} from '../pollutants/helpers/common/constants.js'

describe('customStationsController', () => {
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
      query: {},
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

  it('returns 400 when fields query param is missing', async () => {
    await customStationsController.handler(mockRequest, mockH)

    expect(mockH.code).toHaveBeenCalledWith(HTTP_BAD_REQUEST)
    expect(mockCollection).not.toHaveBeenCalled()
  })

  it('returns 400 when fields query param contains only invalid field names', async () => {
    mockRequest.query = { fields: 'name,location.city,$where' }

    await customStationsController.handler(mockRequest, mockH)

    expect(mockH.code).toHaveBeenCalledWith(HTTP_BAD_REQUEST)
    expect(mockCollection).not.toHaveBeenCalled()
  })

  it('returns selected fields from Mongo when valid fields are provided', async () => {
    mockRequest.query = { fields: 'name, localSiteID , area' }
    mockToArray.mockResolvedValue([
      { name: 'Aston Hill', localSiteID: 'UKA00137', area: 'Wales' }
    ])

    await customStationsController.handler(mockRequest, mockH)

    expect(mockCollection).toHaveBeenCalledWith('monitoringStations')
    expect(mockFind).toHaveBeenCalledWith(
      {},
      {
        projection: { _id: 0, name: 1, localSiteID: 1, area: 1 }
      }
    )
    expect(mockH.response).toHaveBeenCalledWith({
      message: 'Monitoring Stations Custom (1 stations)',
      fields: ['name', 'localSiteID', 'area'],
      stations: [{ name: 'Aston Hill', localSiteID: 'UKA00137', area: 'Wales' }]
    })
    expect(mockH.code).toHaveBeenCalledWith(HTTP_OK)
  })
})
