const { loadConfig } = require('./config');
const { createApp } = require('./app');
const { createKonectClient } = require('./konectClient');

let config;
try {
  config = loadConfig();
} catch (error) {
  console.error(`Configuration error: ${error.message}`);
  process.exit(1);
}

const app = createApp({ config, konectClient: createKonectClient(config.konect) });
app.listen(config.port, () => console.log(`Agentplace knowledge search listening on port ${config.port}`));
