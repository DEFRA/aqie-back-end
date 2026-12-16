import { createLogger } from '../../helpers/logging/logger.js'
import { config } from '../../config/index.js'
import { catchProxyFetchError } from './helpers/catch-proxy-fetch-error.js'
import { fetchOAuthToken } from './helpers/oauth-helpers.js'
import { getLocalAuthorityForCoords } from './helpers/get-local-authority.js'
import { fetchStationDates } from './helpers/fetch-station-dates.js'

const logger = createLogger()

function emptyStationDates() {
  return {
    openDates: new Map(),
    closeDates: new Map(),
    currentPollutants: new Map()
  }
}

async function fetchStationDatesOrDefault(accessToken) {
  try {
    return await fetchStationDates(accessToken)
  } catch (err) {
    logger.warn(
      `Failed to fetch station dates: ${err.message} — openDate/closeDate will be null for all stations`
    )
    return emptyStationDates()
  }
}

function toDateOnly(value) {
  return value ? value.slice(0, 10) : null
}

function getCloseDate(siteId, stationStatus, closeDates) {
  if (stationStatus !== 'closed') {
    return null
  }

  return toDateOnly(closeDates.get(siteId) ?? null)
}

function buildRicardoPayload(item) {
  return {
    id: item.id ?? null,
    siteId: item.siteId ?? null,
    siteName: item.siteName ?? null,
    stationId: item.stationId ?? null,
    localSiteId: item.localSiteId ?? null,
    areaType: item.areaType ?? null,
    networks: Array.isArray(item.networks) ? item.networks : [],
    euSiteId: item.euSiteId ?? null,
    zoneRegion: item.zoneRegion ?? null,
    agglomerationRegion: item.agglomerationRegion ?? null,
    stationStatus: item.stationStatus ?? null,
    stationAddress: item.stationAddress ?? null,
    stationDescription: item.stationDescription ?? null,
    governmentRegion: item.governmentRegion ?? null,
    latitude: item.latitude ?? null,
    longitude: item.longitude ?? null,
    altitude: item.altitude ?? null,
    kerbDistance: item.kerbDistance ?? null,
    siteType: item.siteType ?? null,
    pertAvailable: item.pertAvailable ?? null,
    pollutantsMetaData: Array.isArray(item.pollutantsMetaData)
      ? item.pollutantsMetaData
      : [],
    distanceFromPoint: item.distanceFromPoint ?? null
  }
}

function buildMappedStation({
  item,
  lat,
  lng,
  localAuthority,
  stationStatus,
  openDate,
  closeDate,
  currentPollutants,
  ricardo
}) {
  return {
    name: item.siteName,
    area: item.governmentRegion,
    localAuthority,
    localSiteID: item.siteId,
    areaType: `${item.siteType} ${item.areaType}`,
    location: {
      type: 'Point',
      coordinates: [lat, lng]
    },
    distance: item.distanceFromPoint,
    stationStatus,
    openDate,
    closeDate,
    pollutants: Array.from(currentPollutants.get(item.siteId) ?? []),
    ricardo
  }
}

async function mapStation(item, { openDates, closeDates, currentPollutants }) {
  const lat = Number(item.latitude)
  const lng = Number(item.longitude)
  const localAuthority = await getLocalAuthorityForCoords(lat, lng).catch(
    () => null
  )
  const stationStatus = item.stationStatus ?? null
  const openDate = toDateOnly(openDates.get(item.siteId) ?? null)
  const closeDate = getCloseDate(item.siteId, stationStatus, closeDates)
  const ricardo = buildRicardoPayload(item)

  return buildMappedStation({
    item,
    lat,
    lng,
    localAuthority,
    stationStatus,
    openDate,
    closeDate,
    currentPollutants,
    ricardo
  })
}

/**
 * Fetches all monitoring stations from the Ricardo API, enriches each with a
 * local authority name via the Postcodes.io API, and returns the shaped array.
 *
 * Each station's local authority lookup is performed concurrently. If the
 * Postcodes.io API call fails for an individual station, that station's
 * localAuthority is set to null rather than failing the entire batch.
 *
 * @returns {Promise<Array<{
 *   name: string,
 *   area: string,
 *   localAuthority: string|null,
 *   localSiteID: string,
 *   areaType: string,
 *   location: { type: 'Point', coordinates: [number, number] },
 *   distance: number|null,
 *   stationStatus: string|null,
 *   openDate: string|null,
 *   closeDate: string|null,
 *   pollutants: string[]
 * }>>} Resolves to an array of enriched station objects, or an empty array if
 *   the Ricardo API response is missing or malformed.
 * @throws {Error} If the OAuth token fetch fails.
 */
async function fetchMonitoringStations() {
  const ricardoApiAllDataUrl = config.get('ricardoApiAllDataUrl')

  const accessToken = await fetchOAuthToken(catchProxyFetchError, logger)
  if (!accessToken) {
    throw new Error(
      'Failed to fetch OAuth token for monitoring stations refresh'
    )
  }

  const options = {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    }
  }

  const url = new URL(ricardoApiAllDataUrl)
  url.searchParams.set('with-closed', 'true')

  const [statusCode, dataAll] = await catchProxyFetchError(
    url.toString(),
    options
  )

  if (!dataAll || !Array.isArray(dataAll.member)) {
    logger.warn(
      `Unexpected response from Ricardo all-data endpoint: status=${statusCode}`
    )
    return []
  }

  const { member: stations } = dataAll

  const stationDates = await fetchStationDatesOrDefault(accessToken)

  return Promise.all(stations.map((item) => mapStation(item, stationDates)))
}

/**
 * Persists an array of monitoring stations to the monitoringStations collection
 * using a bulk upsert (replaceOne), matching on station name.
 *
 * @param {object} server - The Hapi server instance with a db property.
 * @param {Array<object>} stations - Array of shaped station objects to upsert.
 * @returns {Promise<void>}
 */
async function saveMonitoringStations(server, stations) {
  try {
    await server.db
      .collection('monitoringStations')
      .bulkWrite(stations.map(toBulkReplace))
    logger.info(`monitoringStations update done: ${stations.length} stations`)
  } catch (error) {
    logger.error(`monitoringStations update error: ${error}`)
  }
}

/**
 * Builds a MongoDB bulkWrite replaceOne operation for a single station.
 * Upserts by station name — inserts if not found, replaces entirely if found.
 *
 * @param {object} item - A shaped station object.
 * @returns {{ replaceOne: { filter: object, replacement: object, upsert: boolean } }}
 */
function toBulkReplace(item) {
  return {
    replaceOne: {
      filter: { name: item.name },
      replacement: item,
      upsert: true
    }
  }
}

export { fetchMonitoringStations, saveMonitoringStations }
