const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');


const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'avatars',
        allowed_formats: ['jpg', 'jpeg', 'png', 'gif' , "webp"],
        transformation: [{ width: 400 , height : 400 , crop: "fill"}]
    },
});

const upload = multer({
    storage , 
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if( !file.mimetype.startsWith('image') ) {
          return cb(new Error("Only Image file is allowed"))
        }
        cb(null , true)
    },
});

module.exports = upload;