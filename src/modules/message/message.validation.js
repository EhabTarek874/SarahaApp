import joi from "joi";
import { generalFields } from "../../middleware/validation.middleware.js";

export const sendMessage = {
    params: joi.object().keys({
        receiverId: generalFields.id.required()
    }).required(),

    body:joi.object().keys({
        content: joi.string().min(2).max(200000)
    }),

    files: joi.array().min(0).max(2)
}

export const deleteMessage = {
    
}
