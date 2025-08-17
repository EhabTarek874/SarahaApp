
export const asyncHandler = (fn) =>{
    return async(req, res, next) =>{
        await fn(req, res, next).catch(error => {
            return next(error, {cause: 500})       // Don't write new Error 
        })
    }
}

export const successResponse = ({res, message ="Done", status=200, data={}})=>{
    return res.status(status).json({message, data})
}

export const globalErrorHandling = (error, req, res, next) =>{ //Error-handling Middleware
        return res.status(error.cause || 400 ).json({
            err_message: error.message, stack:process.env.MOOD ==="DEV"? error.stack :undefined
            })
    }