import { providerEnum, roleEnum, UserModel } from "../../DB/models/User.model.js";
import { asyncHandler, successResponse } from "../../utils/response.js";
import * as DBService  from '../../DB/db.service.js';
import { compareHash, generateHash } from "../../utils/security/hash.security.js";
import { generateEncryption } from "../../utils/security/encryption.security.js";
import { generateLoginCredentials,  getSignatures,  signaturesLevelEnum } from "../../utils/security/token.security.js";
import { OAuth2Client } from 'google-auth-library';
import { emailEvent } from "../../utils/events/email.event.js";
import { customAlphabet } from "nanoid";


export const signup = asyncHandler(
    async(req, res, next) => {
    

        const {fullName, email, password, phone} = req.body;
        // console.log({fullName, email, password, phone});

        
        const hashPassword = await generateHash({ plaintext: password })
        const encPhone =  await generateEncryption({plaintext:phone})
        const otp = customAlphabet('0123456789', 6)()
        const confirmEmailOtp = await generateHash({plaintext: otp})
        if (await DBService.findOne({ model:UserModel , filter: { email } })) {
            return next(new Error('Email Exist', { cause:409 }))
        }
        const expiresAt = new Date(Date.now() + 2 * 60 * 1000);
        const user = await DBService.create({model:UserModel, data:[{
            fullName,
            email, 
            password:hashPassword, 
            phone: encPhone,
            confirmEmailOtp,
            confirmEmailOtpExpiresAt: expiresAt
        }]})

        emailEvent.emit('confirmEmail', { to:email, otp })
         return successResponse({res, status:201, data: {user}})
    }
)





export const login = asyncHandler(
    async(req, res, next) => {

   
        const {email, password} = req.body;
        const user = await DBService.findOne({
            model:UserModel,
            filter:{email, provider: providerEnum.system},
            select:"-gender"
        })
        if (!user) {
            return next(new Error('In-valid Login Data', {cause:404}))
        }
        if (!user.confirmEmail) {
            return next(new Error('Please Verify Your Account First '))
        }
        if (user.deletedAt) {
            return next(new Error('This Account Is Deleted'))
        }
        if (!await compareHash({plaintext: password, hashValue:user.password})) {
            return next(new Error('In-valid Login Data', {cause:404}))
        }
        let signatures = await getSignatures({
            signaturesLevel: user.role != roleEnum.user ? signaturesLevelEnum.system : signaturesLevelEnum.bearer
        })
        // console.log(signatures);
        
        const credentials = await generateLoginCredentials({ user })
        return successResponse({res, data: { credentials }})
        
    }
)


export const sendForgotPassword = asyncHandler(
    async(req, res, next) => {

        const {email} = req.body;
        const otp = customAlphabet("0123456789", 6)()
        const user = await DBService.findOneAndUpdate({
            model:UserModel,
            filter:{
                email,
                confirmEmail: {$exists: true},
                deletedAt: {$exists: false},
                provider:providerEnum.system
            },
            data:{
                forgotPassword: await generateHash({plaintext: otp})
            }
        })
        if (!user) {
            next(new Error("In-Valid Account", {cause: 404}))
        }
        emailEvent.emit("SendForgotPassword", {to:email, subject:"Forgot Password", title:"Reset-Password", otp})

        return successResponse({res }) 
        
    }
)


export const verifyForgotPassword = asyncHandler(
    async(req, res, next) => {

        const {email, otp} = req.body;
        const user = await DBService.findOne({
            model:UserModel,
            filter:{
                email,
                confirmEmail: {$exists: true},
                deletedAt: {$exists: false},
                forgotPassword: {$exists: true},
                provider:providerEnum.system
            }
        })
        if (!user) {
            next(new Error("In-Valid Account", {cause: 404}))
        }
        if (!await compareHash({plaintext:otp, hashValue:user.forgotPassword})) {
            next(new Error("In-Valid OTP", {cause:400}))
        }

        return successResponse({res }) 
        
    }
)


export const resetPassword = asyncHandler(
    async(req, res, next) => {

        const {email, otp, password} = req.body;
        const user = await DBService.findOne({
            model:UserModel,
            filter:{
                email,
                confirmEmail: {$exists: true},
                deletedAt: {$exists: false},
                forgotPassword: {$exists: true},
                provider:providerEnum.system
            }
        })
        if (!user) {
            next(new Error("In-Valid Account", {cause: 404}))
        }
        if (!await compareHash({plaintext:otp, hashValue:user.forgotPassword})) {
            next(new Error("In-Valid OTP", {cause:400}))
        }
        await DBService.updateOne({
            model:UserModel,
            filter:{
                email
            },
            data:{
                password: await generateHash({plaintext: password }),
                changeCredentialsTime: new Date()
            }
        })
        return successResponse({res }) 
        
    }
)




async function verifyGoogleAccount({idToken} = {}){
const client = new OAuth2Client(); {
  const ticket = await client.verifyIdToken({
      idToken,
      audience:process.env.WEB_CLIENT_IDS,
      // Or, if multiple clients access the backend:
      //[WEB_CLIENT_ID_1, WEB_CLIENT_ID_2, WEB_CLIENT_ID_3]
  });
  const payload = ticket.getPayload();
  return payload
}

}





export const signupWithGmail = asyncHandler(
     async(req, res, next) => {
        const {idToken} = req.body;
        const {picture, name, email, email_verified} = await verifyGoogleAccount({idToken});
        if (!email_verified) {
          next(new Error("Not Verified Account", {cause:400}))
        }
        const user = await DBService.findOne({
          model:UserModel,
          filter:{email}
        })
        if (user) {
          if (user.provider === providerEnum.google) {
              const credentials = await generateLoginCredentials({ user })
              return successResponse({res, status:200, data: { credentials }})
            }
          next(new Error("Email Exist"))
        }
        const [newUser] = await DBService.create({
          model:UserModel,
          data:[{
            fullName:name,
            email,
            picture,
            confirmEmail:Date.now(),
            provider: providerEnum.google
          }]
        })
              const credentials = await generateLoginCredentials({ user: newUser })
              return successResponse({res, status:200, data: { credentials }})
              // return successResponse({res, status:201, data: { user: newUser._id }})
    }
)






export const loginWithGmail = asyncHandler(
     async(req, res, next) => {
        const {idToken} = req.body;
        const { email, email_verified } = await verifyGoogleAccount({idToken});
        if (!email_verified) {
          next(new Error("Not Verified Account", {cause:400}))
        }
        const user = await DBService.findOne({
          model:UserModel,
          filter:{email, provider:providerEnum.google}
        })
        if (!user) {
          next(new Error("In-valid Login Data or Provider", {cause:404}))
        }
        const credentials = await generateLoginCredentials({ user })

        return successResponse({res, status:200, data: { credentials }})
    }
)










export const confirmEmail = asyncHandler(
    async(req, res, next) => {
    
        const { email, otp } = req.body;
        const user = await DBService.findOne({
          model:UserModel,
          filter: {
            email,
            confirmEmail: { $exists: false },
            confirmEmailOtp: { $exists: true }
            }
        })
      if (!user) {
    return next(new Error('Invalid Account or Already Verified', { cause: 404 }));
}

if (user.confirmEmailOtpBanExpiresAt && user.confirmEmailOtpBanExpiresAt > Date.now()) {
    return next(new Error('Too many failed attempts, please try again later', { cause: 429 }));
}

if (user.confirmEmailOtpExpiresAt < Date.now()) {
    return next(new Error('OTP expired, please request a new one', { cause: 400 }));
}

if (!await compareHash({ plaintext: otp, hashValue: user.confirmEmailOtp })) {

    const updatedUser = await DBService.updateOne({
        model: UserModel,
        filter: { email },
        data: { $inc: { confirmEmailOtpAttempts: 1 } }
    });

    if (user.confirmEmailOtpAttempts + 1 >= 5) {
        await DBService.updateOne({
            model: UserModel,
            filter: { email },
            data: {
                confirmEmailOtpBanExpiresAt: new Date(Date.now() + 5 * 60 * 1000), 
                confirmEmailOtpAttempts: 0 
            }
        });
        return next(new Error('Too many failed attempts, try again after 5 minutes', { cause: 429 }));
    }

    return next(new Error('Invalid OTP', { cause: 400 }));
}


const updateUser = await DBService.updateOne({
    model: UserModel,
    filter: { email },
    data: {
        confirmEmail: Date.now(),
        $unset: {
            confirmEmailOtp: 1,
            confirmEmailOtpExpiresAt: 1,
            confirmEmailOtpAttempts: 1,
            confirmEmailOtpBanExpiresAt: 1
        },
        $inc: { __v: 1 }
    }
});

return updateUser.matchedCount
    ? successResponse({ res, status: 200, data: { message: 'Email confirmed' } })
    : next(new Error('Failed to confirm email', { cause: 500 }));
    }
)
