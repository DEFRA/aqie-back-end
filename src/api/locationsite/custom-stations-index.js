import { customStationsController } from './custom-stations-controller.js'

const monitoringStationsCustom = {
  plugin: {
    name: 'monitoringStationsCustom',
    register: async (server) => {
      server.route({
        method: 'GET',
        path: '/monitoringStationsCustom',
        ...customStationsController
      })
    }
  }
}

export { monitoringStationsCustom }
