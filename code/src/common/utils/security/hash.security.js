import { hash, genSalt, compare } from "bcrypt";
import { SALT_ROUND } from "../../../../config/config.service.js";
import * as argon2 from 'argon2'
import { HashApproatchEnum } from './../../enums/security.enum.js';
export const generateHash = async ({
  plainText,
  salt = SALT_ROUND,
  minor = "b",
  approach = HashApproatchEnum.bcrypt,
} = {}) => {
  let hashValue;

  switch (approach) {
    case HashApproatchEnum.argon2:
      hashValue = await argon2.hash(plainText);
      break;

    default:
      const generatedSalt = await genSalt(salt, minor);
      hashValue = await hash(plainText, generatedSalt);
      break;
  }

  return hashValue;
}; 



export const compareHash = async ({
  plainText,
  cipherText,
  approach = HashApproatchEnum.bcrypt,
} = {}) => {
  let match = false

  switch (approach) {
    case HashApproatchEnum.argon2:
      match = await argon2.verify(cipherText, plainText);
      break;

    default:
      match = await compare(plainText, cipherText);
      break;
  }

  return match;
}; 