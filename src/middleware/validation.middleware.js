import { Types } from "mongoose";
import { asyncHandler } from "../utils/response.js";
import  joi  from 'joi';
import { genderEnum } from "../DB/models/User.model.js";


export const generalFields = {
     fullName: joi.string().min(2).max(20).messages({
          "string.min": "Min Name Length Is 2 Char",
          "any.required": "FullName Is Mandatory",
        }),
        email: joi.string().email({minDomainSegments: 2 , maxDomainSegments:3, tlds:{allow: ['net','com','edu']}  }),
        password: joi.string().pattern(new RegExp(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[a-zA-Z]).{8,}$/)),
        confirmPassword: joi.string().valid(joi.ref('password'))
          .messages({
            "any.only": "Confirm password must match password",
            "any.required": "Confirm Password is required"
          }),
        phone: joi.string().pattern(new RegExp(/^(002|\+2)?01[0125][0-9]{8}$/)),
        otp: joi.string().pattern(new RegExp(/^\d{6}$/)),
        gender: joi.string().valid(...Object.values(genderEnum)),
        id: joi.string().custom((value, helper) =>{
            // console.log({helper});
            // console.log(value);
            // console.log(Types.ObjectId.isValid(value));
        return Types.ObjectId.isValid(value) || helper.message('In-valid ObjectId')
                    
            }),


    file:  {
                fieldname: joi.string().required(),
                originalname: joi.string().required(),
                encoding: joi.string().required(),
                mimetype: joi.string().required(),
                finalPath: joi.string().required(),
                destination:joi.string().required(),
                filename: joi.string().required(),
                path: joi.string().required(),
                size: joi.number().positive().required()
            },

}


export const validation = (schema) => {
    return asyncHandler(async (req, res, next) => {

        console.log(req.files);
        
        const validationError = []


        for (const key of Object.keys(schema)) {
            const validationResult = schema[key].validate(req[key], { abortEarly: false })
            if (validationResult.error) {
                validationError.push({key, details:validationResult.error.details.map(ele => {
                    return {message: ele.message, path: ele.path[0]}
                })})  
            }

            if (validationError.length) {
                return res.status(400).json({err_message: "validation Error", validationError})
            }
        }

        return next()

        // const validationResult = schema.validate({...req.body,...req.query }, {
        // abortEarly: false,
        // });
        // if (validationResult.error) {
        // return res.status(400).json({err_message:"Validation Error",  validationResult });
        // }
        // return next()
    });
};



