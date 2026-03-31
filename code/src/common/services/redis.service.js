import { json } from "express";
import { redisClient } from "../../DB/index.js";
import { EmailEnum } from './../enums/email.enum.js';

export const set = async ({ key, value, ttl } = {}) => {
  try {
    console.log({ key, value, ttl });

    let data = typeof value === "string" ? value : JSON.stringify(value);

    return ttl
      ? await redisClient.set(key, data, { EX: ttl })
      : await redisClient.set(key, data);
  } catch (error) {
    console.log(`fail in redis set operation ${error}`);
    throw error;
  }
};

export const update = async ({ key, value, ttl } = {}) => {
  try {
    if (!(await redisClient.exists(key))) return 0;

    return await set({ key, value, ttl });
  } catch (error) {
    console.log(`fail in redis set operation ${error}`);
  }
};

export const get = async ({ key } = {}) => {
  try {
    return JSON.parse(await redisClient.get(key));
  } catch (error) {
    return await redisClient.get(key);
  }
};

export const ttl = async ({ key } = {}) => {
  try {
    return await redisClient.ttl(key);
  } catch (error) {
    console.log(`fail in redis set operation ${error}`);
  }
};

export const exists = async ({ key } = {}) => {
  try {
    return await redisClient.exists(key);
  } catch (error) {
    console.log(`fail in redis exists operation ${error}`);
  }
};

export const incr = async ({ key } = {}) => {
  try {
    return await redisClient.incr(key);
  } catch (error) {
    console.log(`fail in redis incr operation ${error}`);
  }
};

export const expire = async ({ key, ttl } = {}) => {
  try {
    return await redisClient.expire(key, ttl);
  } catch (error) {
    console.log(`fail in redis add expire operation ${error}`);
  }
};

export const mget = async (keys = []) => {
  try {
    if (!keys.length) return 0;
    return await redisClient.mGet(keys);
  } catch (error) {
    console.log(`fail in redis mget operation ${error}`);
  }
};

export const keys = async (prefix) => {
  try {
    const pattern = `${prefix}*`;
    const foundKeys = await redisClient.keys(pattern);
    return foundKeys;
  } catch (error) {
    console.log(`fail in redis keys operation ${error}`);
    return [];
  }
};

export const deleteKey = async (key) => {
  try {
    if (!key.length) return 0;
    return await redisClient.del(key);
  } catch (error) {
    console.log(`fail in redis del operation ${error}`);
  }
};

export const baseRevokeTokenKey = (userId) => {
  return `RevokeTokenKey::${userId.toString()}`;
};

export const revokeTokenKey = ({ userId, jti }) => {
  if (!userId || !jti) {
    throw new Error("Invalid revoke token key data");
  }
  return `${baseRevokeTokenKey(userId)}::${jti}`;
};

export const otpKey = ({ email, subject = EmailEnum.confirmEmail }) => {
  return `OTP::User::${email}::${subject}`;
};

export const maxAttemptOtpKey = ({ email, subject = EmailEnum.confirmEmail } = {}) => {
  return `${otpKey({ email, subject })}::MaxTrial`;
};

export const blockOtpKey = ({ email, subject = EmailEnum.confirmEmail } = {}) => {
  return `${otpKey({ email, subject })}::block`;
};