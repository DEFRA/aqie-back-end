import { ricardoStationsController } from './ricardo-stations-controller.js'

const monitoringStationsRicardo = {
  plugin: {
    name: 'monitoringStationsRicardo',
    register: async (server) => {
      server.route({
        method: 'GET',
        path: '/Sitemetadata',
        ...ricardoStationsController
      })
    }
  }
}

export { monitoringStationsRicardo }
