import {
  ACCESS_TOKEN_EXPIRES_IN,
  REFRESH_TOKEN_EXPIRES_IN,
  USER_ACCESS_TOKEN_SECRET_KEY,
  USER_REFRESH_TOKEN_SECRET_KEY,
  SYSTEM_REFRESH_TOKEN_SECRET_KEY,
  SYSTEM_ACCESS_TOKEN_SECRET_KEY,
} from "../../../../config/config.service.js";
import jwt from "jsonwebtoken";
import { findOne } from './../../../DB/database.repository.js';
import { UserModel } from './../../../DB/model/user.model.js';
import { BadRequestException, ConflictException, NotFoundException, UnauthorizedException } from './../response/error.response.js';
import { tokenTypeEnum } from "../../enums/security.enum.js";
import { RoleEnum } from "../../enums/user.enum.js";
import { randomUUID } from 'node:crypto';
import { get } from "../../services/index.js";
import { revokeTokenKey } from './../../services/redis.service.js';



export const generateToken = async ({
  payload = {},
  secret = USER_ACCESS_TOKEN_SECRET_KEY,
  options = {},
} = {}) => {
  return jwt.sign(payload, secret, options);
};

export const verifyToken = async ({
  token = {},
  secret = USER_ACCESS_TOKEN_SECRET_KEY
} = {}) => {
  return jwt.verify(token, secret);
};

export const getTokenSignature  = async ({tokenType = tokenTypeEnum.Access, level} = {}) => {
  const {accessSignature, refreshSignature} = await detectSignaturesLevel(level)
  let signature = undefined;
  switch (tokenType) {
    case tokenTypeEnum.Refresh:
      signature = refreshSignature;
      break;

    default:
      signature = accessSignature;
      break;
  }
  console.log({signature});
  return signature
}

export const detectSignaturesLevel = async (level) => {
  let signatures = {accessSignature: undefined, refreshSignature: undefined}
  switch (level) {
    case RoleEnum.Admin:
      signatures = {
        accessSignature: SYSTEM_ACCESS_TOKEN_SECRET_KEY,
        refreshSignature: SYSTEM_REFRESH_TOKEN_SECRET_KEY,
      };
      break;

    default:
      signatures = {
        accessSignature: USER_ACCESS_TOKEN_SECRET_KEY,
        refreshSignature: USER_REFRESH_TOKEN_SECRET_KEY,
      };
      break;
  }
  return signatures;
};

export const decodeToken = async ({token, tokenType = tokenTypeEnum.Access} = {}) => {
  const decoded = jwt.decode(token);

  if (!decoded) {
    throw BadRequestException({ message: "invalid token" });
  }

    if (!decoded?.aud) {
      throw BadRequestException({
        message: "missing token audience",
      });
    }
    const aud = Array.isArray(decoded.aud) ? decoded.aud : [decoded.aud];
    const [tokenApproach, level] = aud;
    if (tokenType !== tokenApproach) {
      throw ConflictException({
        message: `unexpected token mechanism we expicted ${tokenType} while you used ${tokenApproach}`,
      });
    }

    if (
      decoded.jti &&
      (await get({
        key: revokeTokenKey({ userId: decoded.sub, jti: decoded.jti }),
      }))
    ) {
      throw UnauthorizedException({ message: "Invalid login session" });
    }
    const secret = await getTokenSignature({tokenType: tokenApproach, level})
    const verifiedData = jwt.verify(token, secret);
    const user = await findOne({
      model: UserModel,
      filter: { _id: verifiedData.sub },
    });
    if (!user) {
      throw NotFoundException({ message: "I don,t have account for you now " });
    }
    // console.log({ changeCredentialsTime: user.changeCredentialsTime?.getTime(), iat: decoded.iat * 1000});
    if (user.changeCredentialsTime && user.changeCredentialsTime?.getTime() >= decoded.iat * 1000) {
      throw UnauthorizedException({ message: "Invalid login session" });
    } 
    return {user, decoded}
}

export const createLoginCredentials = async (user, issuer) => {
  const {accessSignature, refreshSignature} = await detectSignaturesLevel(user.role)


  const jwtid = randomUUID()

  const access_token = await generateToken({
    payload: { sub: user._id, extra: 250 },
    secret: accessSignature,
    options: {
      issuer,
      audience: [tokenTypeEnum.Access, user.role],
      expiresIn: ACCESS_TOKEN_EXPIRES_IN,
      jwtid,
    },
  });

  const refresh_token = await generateToken({
    payload: { sub: user._id, extra: 250 },
    secret: refreshSignature,
    options: {
      issuer,
      audience: [tokenTypeEnum.Refresh, user.role],
      expiresIn: REFRESH_TOKEN_EXPIRES_IN,
      jwtid,
    },
  });

  return { access_token, refresh_token };
};
