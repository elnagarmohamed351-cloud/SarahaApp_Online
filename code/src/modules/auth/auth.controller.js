import { Router } from 'express'
import {  confirmEmail, login, requestForgotPassword, resendconfirmEmail, resetForgotPasswordCode, signup, signupWithGmail, verifyForgotPassword } from './auth.service.js';
import { successResponse } from '../../common/utils/response/success.response.js';
import {validation} from "./../../middleware/validation.middleware.js";
import * as validators from './auth.validation.js'
import { ipKeyGenerator, rateLimit } from 'express-rate-limit'
import geoip from 'geoip-lite'
import { redisClient } from './../../DB/redis.connection.js';
import { deleteKey } from '../../common/services/redis.service.js';

const router = Router(); 


const loginLimiter = rateLimit({
  windowMs: 2 * 60 * 1000,
  limit: async function (req) {
    // const {country_code} = await fromWhere(req.ip) || {}

    const { country } = geoip.lookup(req.ip) || {};
    console.log(geoip.lookup(req.ip));
    console.log({ country });

    return country == "EG" ? 5 : 3;
  },
  // statusCode: 500,
  // message: "Too many trail",
  // legacyHeaders: true,
  // skipFailedRequests: true,
  skipSuccessfulRequests: true,
  // standardHeaders: "draft-8",
  requestPropertyName: "rateLimit",
  handler: (req, res, next) => {
    return res.status(429).json({ message: "Too many request" });
  },
  keyGenerator: (req, res, next) => {
    console.log(req.headers["x-forwarded-for"]);

    const ip = ipKeyGenerator(req.ip, 56);

    console.log(`${ip}-${req.path}`);

    return `${ip}-${req.path}`;
  },
  store: {
    async incr(key, cb) {
      // get called by keyGenerator
      try {
        const count = await redisClient.incr(key);
        if (count === 1) await redisClient.expire(key, 120); // 2 min TTL
        cb(null, count);
      } catch (err) {
        cb(err);
      }
    },

    async decrement(key) {
      // called by kipFailedRequests:true ,  skipSuccessfulRequests:true,
      await redisClient.decr(key);
    },
  },
});


router.post("/login", loginLimiter, validation(login), async (req, res, next) => {
  const credentials = await login(req.body, `${req.protocol}://${req.host}`);
  await deleteKey(`${req.ip}-${req.path}`)
  return successResponse({ res, status: 201, data: { ...credentials } });
});


router.post(
  "/signup",
  validation(validators.signup),
  async (req, res, next) => {
    const account = await signup(req.body);
    return successResponse({ res, status: 201, data: { account } });
  },
);


router.post(
  "/request-forgot-password",
  validation(validators.resendconfirmEmail),
  async (req, res, next) => {
    const account = await requestForgotPassword(req.body);
    return successResponse({ res, status: 201, data: { account } });
  },
);



router.patch(
  "/verify-forgot-password",
  validation(validators.confirmEmail),
  async (req, res, next) => {
    const account = await verifyForgotPassword(req.body);
    return successResponse({ res, status: 201, data: { account } });
  },
);


router.patch(
  "/reset-forgot-password-code",
  validation(validators.resetForgotPasswordCode),
  async (req, res, next) => {
    const account = await resetForgotPasswordCode(req.body);
    return successResponse({ res, status: 201, data: { account } });
  },
);



router.patch(
  "/confirm-email",
  validation(validators.confirmEmail),
  async (req, res, next) => {
    const account = await confirmEmail(req.body);
    return successResponse({ res, });
  },
);


router.patch(
  "/resend-confirm-email",
  validation(validators.resendconfirmEmail),
  async (req, res, next) => {
    const account = await resendconfirmEmail(req.body);
    return successResponse({ res });
  },
);


router.post("/signup/gmail", async (req, res, next) => {
  const {status, credentials} = await signupWithGmail(
    req.body.idToken,
    `${req.protocol}://${req.host}`,
  );
  return successResponse({ res, status, data: { credentials } });
});


export default router