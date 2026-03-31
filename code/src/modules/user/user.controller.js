import { Router } from "express";
import {
  logout,
  profile,
  profileCoverImage,
  profileImage,
  rotateToken,
  shareProfile,
  updatePassword,
} from "./user.service.js";
import { successResponse } from './../../common/utils/response/success.response.js';
import { authentication, authorization } from './../../middleware/authentication.middleware.js';
import { tokenTypeEnum } from "../../common/enums/security.enum.js";
import { endpoint } from './user.authorization.js';
import * as validators from './user.validation.js'
import { validation } from './../../middleware/validation.middleware.js';
import { localFileUpload, fileFieldValidation } from "../../common/utils/multer/index.js";


const router=Router()

router.post("/logout", authentication(), async (req, res, next) => {
    const status = await logout(req.user, req.body.flag, req.decoded);
    return successResponse({ res, status})
})

router.patch(
  "/profile-cover-image",
  authentication(),
  localFileUpload({
    customPath: "users/profile/cover",
    validation: fileFieldValidation.image,
  }).array("attachments", 5),
  validation(validators.profileCoverImage),
  async (req, res, next) => {
    const account = await profileCoverImage(req.files, req.user);
    return successResponse({ res, data: { account } });
  },
);


router.patch(
  "/profile-image", authentication(),
  localFileUpload({ customPath: "users/profile", validation: fileFieldValidation.image }).single("attachment"),
  validation(validators.profileImage),
  async (req, res, next) => {
    const account = await profileImage(req.file, req.user)
    return successResponse({ res, data: { account } });
  }, 
);

router.patch(
  "/password",
  authentication(),

  validation(validators.updatePassword),
  async (req, res, next) => {
    const account = await updatePassword(req.body, req.user, `${req.protocol}://${req.host}`);
    return successResponse({ res, data: { account } });
  },
);

router.get("/", authentication(), authorization(endpoint.profile), async (req,res,next)=>{
  const account = await profile(req.user);
  return successResponse({ res, data: { account } });
  // return res.status(200).json({message:"Profile" , result})
}) 

router.get("/:userId/share-profile", validation(validators.shareProfiel), async (req, res, next) => {
    const account = await shareProfile(req.params.userId);
    return successResponse({ res, data: { account } });
    // return res.status(200).json({message:"Profile" , result})
  },
); 

router.post("/rotate-token", authentication(tokenTypeEnum.Refresh), async (req, res, next) => {
    const credentials = await rotateToken(req.user, req.decoded, `${req.protocol}://${req.host}`)
    return successResponse({res, status:201, data:{...credentials}})
})

export default router