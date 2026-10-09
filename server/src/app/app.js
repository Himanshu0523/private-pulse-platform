const express = require('express');
const { setupMiddleware, errorHandler } = require('./middleware');
const setupRoutes = require('./routes');

const app = express();

setupMiddleware(app);
setupRoutes(app);

app.use('/uploads', express.static('uploads'));
app.use(errorHandler);

module.exports = app;
