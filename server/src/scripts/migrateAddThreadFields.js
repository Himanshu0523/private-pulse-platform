const mongoose = require("mongoose");
require("dotenv").config();


const MONGO_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/pulse";

(async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log("Connected to MongoDB");
        
        const result = await mongoose.connection.db
          .collection("messages")
          .updateMany(
            { isThreadReply: { $exists: false } },   // only docs missing the field
            {
              $set: {
                isThreadReply: false,
                threadRoot: null,
                parentMessage: null,
                replyCount: 0,
                lastReplyAt: null,
              },
            }
          );
          console.log(`Migration complete. Updated ${result.modifiedCount} documents.`)
          process.exit(0);
        }
    catch (err) {
        console.error("Migration failed: ", err);
        process.exit(1);
    }
})();