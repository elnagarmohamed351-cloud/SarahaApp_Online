import Joi from "joi";
import { generalValidationFields } from "./../../common/utils/validation.js";

export const login = {
  body: Joi.object()
    .keys({
      email: generalValidationFields.email.required(),
      password: generalValidationFields.password.required(),
    })
    .required(),
};

export const signup = {
  body: login.body
    .append()
    .keys({
      firstName: generalValidationFields.firstName.required(),
      lastName: generalValidationFields.lastName.required(),
      phone: generalValidationFields.phone.required(),
      confirmPassword: generalValidationFields
        .confirmPassword("password")
        .required(),
    })
    .required(),
};

export const resendconfirmEmail = {
  body: Joi.object()
    .keys({
      email: generalValidationFields.email.required(),
    })
    .required(),
};

export const confirmEmail = {
  body: resendconfirmEmail.body
    .append({
      otp: generalValidationFields.otp.required(),
    })
    .required(),
};

export const resetForgotPasswordCode = {
  body: confirmEmail.body
    .append({
      password: generalValidationFields.password.required(),
      confirmPassword: generalValidationFields
        .confirmPassword("password")
        .required()
    })
    .required(),
};