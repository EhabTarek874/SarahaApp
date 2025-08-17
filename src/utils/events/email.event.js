import {EventEmitter} from 'node:events'
import { sendEmail } from '../email.js';
import { verifyEmailTemplate } from '../templates/verify.email.template.js';
export const emailEvent = new EventEmitter()

emailEvent.on("confirmEmail", async (data) =>{
            await sendEmail({to:data.to, subject: data.subject || "confirm-Email", html:verifyEmailTemplate({otp:data.otp})
               
            }).catch(error =>{
                console.log(`Fail To Send Email To ${data.to}`);
                console.log("OTP SENT =>", data.otp);
            })
    
})


emailEvent.on("SendForgotPassword", async (data) =>{
            await sendEmail({to:data.to, subject: data.subject || "Forgot-Email", html:verifyEmailTemplate({otp:data.otp, title:data.title})
               
            }).catch(error =>{
                console.log(`Fail To Send Email To ${data.to}`);
                console.log("OTP SENT =>", data.otp);
            })
    
})