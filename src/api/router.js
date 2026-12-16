import { health } from './health/index.js'
import { config } from '../config/index.js'
import {
  metOfficeForecastRead,
  metOfficeForecastList
} from './metOfficeForecast/index.js'
import { monitoringStationInfo } from './locationsite/index.js'
import { monitoringStations } from './locationsite/cached-stations-index.js'
import { monitoringStationsRicardo } from './locationsite/ricardo-stations-index.js'
import { monitoringStationHistory } from './locationsite/history-index.js'
import { monitoringStationsCustom } from './locationsite/custom-stations-index.js'
import { aurnData } from './aurn/index.js'

const allowOriginUrl = config.get('allowOriginUrl')
const router = {
  plugin: {
    name: 'Router',
    register: async (server) => {
      await server.register([
        health,
        metOfficeForecastRead,
        metOfficeForecastList,
        monitoringStationInfo,
        monitoringStations,
        monitoringStationsRicardo,
        monitoringStationHistory,
        monitoringStationsCustom,
        aurnData
      ])
    }
  },
  cors: {
    origin: [allowOriginUrl], // Allow only this domain
    headers:
      'Access-Control-Allow-Headers: Origin, Content-Type, Accept, X-Requested-With', // all default apart from Accept-language
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], // all default apart from PATCH
    credentials: true,
    additionalHeaders: ['cache-control', 'x-requested-with'],
    preflightContinue: false
  }
}

export { router }
