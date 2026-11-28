import {createApp,parseOrigin} from './app'
import {openPool,required} from './db'

const port = Number(required('PORT'))
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT geçerli bir TCP portu olmalı.')
const db = openPool()
const server = createApp(db,parseOrigin(required('PUBLIC_URL'))).listen(port)
const stop = () => server.close(() => { void db.end() })
process.once('SIGTERM',stop)
process.once('SIGINT',stop)
