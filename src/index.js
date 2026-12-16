'use strict';

const { createServer } = require('./server');
const { createStore } = require('./store');

if (process.env.NODE_ENV === 'production' && !process.env.INTERNAL_KEY) {
  process.stderr.write('В production нужно задать INTERNAL_KEY\n');
  process.exit(1);
}

const port = Number(process.env.PORT || 4002);
const store = createStore({ file: process.env.DATA_FILE || null });
const server = createServer({ store }).listen(port, () => {
  process.stdout.write(`core-service слушает порт ${port}${process.env.DATA_FILE ? `, база ${process.env.DATA_FILE}` : ' (данные в памяти)'}\n`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => {
    store.close();
    process.exit(0);
  }));
}
