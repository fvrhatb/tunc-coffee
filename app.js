// CloudLinux Node.js Selector / Passenger CommonJS startup file.
const path = require('node:path')
const fs = require('node:fs')
const envFile = path.join(__dirname, '.env')
if (fs.existsSync(envFile)) process.loadEnvFile(envFile)
require('./server/dist/server/index.js')
