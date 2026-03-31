import Joi from 'joi';
import { Types } from 'mongoose';



export const generalValidationFields = {
  firstName: Joi.string().messages({
    "any.required": "firstName is required",
    "string.empty": "firstName cannot be empty",
  }),
  lastName: Joi.string().messages({
    "any.required": "lastName is required",
    "string.empty": "lastName cannot be empty",
  }),
  email: Joi.string().email().messages({
    "any.required": "email is required",
  }),
  password: Joi.string().pattern(
    new RegExp(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*\W).{8,16}$/),
  ),
  phone: Joi.string().pattern(new RegExp(/^(0020|\+201|01)(0|1|2|5)\d{8}$/)),
  confirmPassword: function (path = "password") {
    return Joi.string().valid(Joi.ref(path));
  },
  otp: Joi.string().pattern(
    new RegExp(/^\d{6}$/)
  ),
  id: Joi.string().custom((value, helper) => {
    console.log({ value, helper });
    return Types.ObjectId.isValid(value)
      ? true
      : helper.message("Invalid objectId");
  }),
  file: function (validation = []) {
    return Joi.object().keys({
      fieldname: Joi.string().required(),
      originalname: Joi.string().required(),
      encoding: Joi.string().required(),
      mimetype: Joi.string()
        .valid(...Object.values(validation))
        .required(),
      // finalPath: Joi.string().required(),
      destination: Joi.string().required(),
      filename: Joi.string().required(),
      path: Joi.string().required(),
      size: Joi.number().required(),
    }).unknown(true);
  },
};




