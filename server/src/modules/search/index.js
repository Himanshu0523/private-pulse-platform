const searchController = require('./interfaces/search.controller');
const searchRoutes = require('./interfaces/search.routes');
const SearchQuery = require('../../models/SearchQuery');

module.exports = {
  interfaces: {
    searchController,
    searchRoutes,
  },
  infrastructure: {
    searchQueryModel: SearchQuery,
  },
};
