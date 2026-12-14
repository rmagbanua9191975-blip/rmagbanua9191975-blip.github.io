import { DataService } from '../../js/data/service.js'
import { legacyPositionTitleUpdates } from '../../js/data/roles.js'

let ready

export function ensurePrototypeStore() {
  if (!ready) {
    ready = DataService.init().then(async () => {
      const positions = await DataService.all('positions')
      for (const position of positions) {
        const title = legacyPositionTitleUpdates[position.title]
        if (title) await DataService.update('positions', position.id, { title })
      }
    })
  }
  return ready
}
