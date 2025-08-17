import nodemailer from 'nodemailer';

export const sendEmail = async({to, subject, html}) =>{
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth:{
            user:process.env.APP_EMAIL,
            pass:process.env.APP_PASSWORD,
        },
    });

    const mailOptions = {
        from: '"Saraha App" <youremail@gmail.com>',
        to,
        subject,
        html
    };
    const info = await transporter.sendMail(mailOptions);
    return info
}
