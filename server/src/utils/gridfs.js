const mongoose = require('mongoose');
const { GridFSBucket } = require('mongodb');

let bucket = null;

const getGridFSBucket = () => {
  if (bucket) return bucket;
  const conn = mongoose.connection;
  bucket = new GridFSBucket(conn.db, { bucketName: 'uploads' });
  return bucket;
};

module.exports = { getGridFSBucket };