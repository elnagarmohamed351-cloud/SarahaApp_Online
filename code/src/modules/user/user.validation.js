import Joi from "joi";
import {
  fileFieldValidation,
  generalValidationFields,
} from "../../common/utils/index.js";

export const shareProfiel = {
  params: Joi.object()
    .keys({
      userId: generalValidationFields.id.required(),
    })
    .required(),
};


export const updatePassword = {
  body: Joi.object().keys({
    oldPassword: generalValidationFields.password.required(),
    password: generalValidationFields.password.not(Joi.ref("oldPassword")).required(),
    confirmPassword: generalValidationFields.confirmPassword("password").required()
  }).required()
};



export const profileImage = {
  file: generalValidationFields.file(fileFieldValidation.image).required(),
};

export const profileCoverImage = {
  files: Joi.array()
    .items(generalValidationFields.file(fileFieldValidation.image).required())
    .min(1)
    .max(5)
    .required(),
};


export const profileAttachments = {
  file: Joi.object()
    .keys({
      profileImage: Joi.array()
        .items(
          generalValidationFields.file(fileFieldValidation.image).required(),
        )
        .length(1)
        .required(),
      profileCoverImage: Joi.array()
        .items(
          generalValidationFields.file(fileFieldValidation.image).required(),
        )
        .min(1)
        .max(5)
        .required(),
    })
    .required(),
};