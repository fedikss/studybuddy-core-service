'use strict';

const { createServer } = require('./server');
const { createStore } = require('./store');

if (process.env.NODE_ENV === 'production' && !process.env.INTERNAL_KEY) {
  process.stderr.write('В production нужно задать INTERNAL_KEY\n');
  process.exit(1);
}

const port = Number(process.env.PORT || 4002);
createServer({ store: createStore({ file: process.env.DATA_FILE || null }) }).listen(port, () => {
  process.stdout.write(`core-service слушает порт ${port}\n`);
});
