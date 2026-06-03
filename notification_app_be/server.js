const express = require('express');
const { Log } = require('../logging_middleware/logger.js');

const app = express();

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/validate-bool', (req, res, next) => {
  const receivedValue = req.query.enabled;

  if (receivedValue !== 'true' && receivedValue !== 'false') {
    const error = new Error('received string, expected bool');
    error.kind = 'validation';
    return next(error);
  }

  res.json({ enabled: receivedValue === 'true' });
});

app.get('/db-failure', async (req, res, next) => {
  try {
    throw new Error('Critical database connection failure.');
  } catch (error) {
    error.kind = 'database';
    next(error);
  }
});

app.use(async (err, req, res, next) => {
  try {
    if (err.kind === 'database') {
      await Log('backend', 'fatal', 'db', 'Critical database connection failure.');
    } else {
      await Log('backend', 'error', 'handler', 'received string, expected bool');
    }
  } catch (logError) {
    console.log('Log API request failed:', logError?.message || logError);
  }

  res.status(500).json({
    message: err.message || 'Internal server error',
  });
});

module.exports = app;

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}