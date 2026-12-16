import { HTTP_OK } from '../pollutants/helpers/common/constants.js'

const ricardoStationsController = {
  handler: async (request, h) => {
    const stations = await request.db
      .collection('monitoringStations')
      .find({}, { projection: { _id: 0, ricardo: 1 } })
      .toArray()

    const ricardoStations = stations
      .map((station) => station.ricardo)
      .filter(Boolean)

    const message =
      ricardoStations.length === 0
        ? 'No Ricardo station cache available.'
        : `Ricardo station cache (${ricardoStations.length} stations)`

    return h.response({ message, stations: ricardoStations }).code(HTTP_OK)
  }
}

export { ricardoStationsController }
