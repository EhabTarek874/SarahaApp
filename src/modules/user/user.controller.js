import { auth, authentication } from '../../middleware/authentication.middleware.js';
import { tokenTypeEnum } from '../../utils/security/token.security.js';
import { endPoint } from './user.authorization.js';
import * as userService from './user.service.js'
import {validation} from '../../middleware/validation.middleware.js'
import * as validators from './user.validation.js'
import { Router } from "express";
import { fileValidation, localFileUpload } from '../../utils/multer/local.multer.js';
import { cloudFileUpload } from '../../utils/multer/cloud.multer.js';

const router = Router();

router.post("/logout", authentication(), userService.logout)

router.get('/', auth({accessRoles:endPoint.profile}),validation(validators.logout) , userService.profile)

router.get('/refresh-token', authentication({tokenType: tokenTypeEnum.refresh}) , userService.getNewLoginCredential)

router.get('/:userId', validation(validators.shareProfile) ,userService.shareProfile)

router.patch('/', authentication(),validation(validators.updateBasicInfo), userService.updateBasicInfo )

router.patch('/password', authentication(),validation(validators.updatePassword), userService.updatePassword )

router.patch('/profile-image', authentication(), cloudFileUpload({validation:fileValidation.image}).single("image"),userService.profileImage )


router.patch(
  '/profile-cover-images',
  authentication(),
  cloudFileUpload({
    validation: [...fileValidation.image, ...fileValidation.pdf]
  }).any(),
  userService.profileCoverImage
)


// router.patch('/profile-cover-images', authentication(), localFileUpload({customPath:"User"}).any(),
// userService.profileCoverImage )


router.patch('/:userId/restore-account', auth({accessRoles:endPoint.restoreAccount}),validation(validators.restoreAccount), userService.restoreAccount )

router.delete('{/:userId}/freeze-account',
    validation(validators.freezeAccount),
    authentication(),
    userService.freezeAccount )

router.delete('/:userId',
    validation(validators.deleteAccount),
    authentication(),
    userService.deleteAccount )

export default router