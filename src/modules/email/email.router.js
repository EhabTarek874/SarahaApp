import { Router } from 'express';
import { sendEmailController } from './email.controller.js';

const router = Router();

router.post('/send', sendEmailController);

export default router;