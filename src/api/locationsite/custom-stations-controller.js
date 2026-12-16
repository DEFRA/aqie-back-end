import {
  HTTP_OK,
  HTTP_BAD_REQUEST
} from '../pollutants/helpers/common/constants.js'

function parseRequestedFields(fieldsRaw) {
  if (typeof fieldsRaw !== 'string' || fieldsRaw.trim() === '') {
    return []
  }

  const fields = fieldsRaw
    .split(',')
    .map((field) => field.trim())
    .filter(Boolean)

  // Keep only simple mongo-safe top-level field names.
  return fields.filter((field) => /^[A-Za-z0-9_]+$/.test(field))
}

const customStationsController = {
  handler: async (request, h) => {
    const requestedFields = parseRequestedFields(request.query?.fields)

    if (requestedFields.length === 0) {
      return h
        .response({
          error: 'Bad Request',
          message:
            'Query param "fields" is required. Example: /monitoringStationsCustom?fields=name,localSiteID,area'
        })
        .code(HTTP_BAD_REQUEST)
    }

    const projection = { _id: 0 }
    for (const field of requestedFields) {
      projection[field] = 1
    }

    const stations =
      (await request.db
        .collection('monitoringStations')
        .find({}, { projection })
        .toArray()) ?? []

    return h
      .response({
        message: `Monitoring Stations Custom (${stations.length} stations)`,
        fields: requestedFields,
        stations
      })
      .code(HTTP_OK)
  }
}

export { customStationsController }
