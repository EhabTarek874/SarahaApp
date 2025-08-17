import multer from "multer";


export const fileValidation = {
    image: ['image/jpeg', 'image/png', 'image/gif', 'image/jpg', 'image/webp'],
    pdf: ['application/pdf', 'application/msword']
}
export const cloudFileUpload = ({  validation = [] } = {})=>{

    const storage = multer.diskStorage({})

    const fileFilter = function(req, file, callback){        
        if (validation.includes(file.mimetype)) {
            return callback(null, true)
        }
        return  callback("in-valid file format", false )
    }
    return multer({
        dest:'./temp',
        fileFilter,
        storage
    })
}