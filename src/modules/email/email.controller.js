import { sendEmail } from '../../utils/email.js';
import { asyncHandler, successResponse } from '../../utils/response.js';

export const sendEmailController = asyncHandler(async (req, res, next) => {
  const { to, subject, html } = req.body;

  const info = await sendEmail({ to, subject, html });

  return successResponse({ res, data: { message: "Email sent", info } });
});