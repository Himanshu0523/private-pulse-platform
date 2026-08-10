const mongoose = require('mongoose');
const { GridFSBucket } = require('mongodb');

let bucket = null;

// Keep bucket reset on connection close/disconnect/error, so it's recreated on next call.
mongoose.connection.on('disconnected', () => {
  console.log('Mongoose disconnected: clearing GridFS Bucket reference');
  bucket = null;
});

mongoose.connection.on('close', () => {
  console.log('Mongoose connection closed: clearing GridFS Bucket reference');
  bucket = null;
});

const getGridFSBucket = () => {
  const conn = mongoose.connection;
  if (!conn || !conn.db) {
    throw new Error('Database not connected. Cannot initialize GridFSBucket.');
  }
  if (!bucket) {
    bucket = new GridFSBucket(conn.db, { bucketName: 'uploads' });
    console.log('GridFS Bucket initialized');
  }
  return bucket;
};

module.exports = { getGridFSBucket };