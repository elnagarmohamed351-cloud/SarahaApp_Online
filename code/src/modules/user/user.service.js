import { create, findOne, deleteMany } from "./../../DB/database.repository.js";
import { UserModel } from "./../../DB/model/user.model.js";
import { compareHash, ConflictException, createLoginCredentials, generateDecryption, generateEncryption, generateHash, NotFoundException } from "../../common/utils/index.js";
import { logoutEnum } from './../../common/enums/security.enum.js';
import { tokenModel } from "../../DB/model/token.model.js";
import { ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_IN } from './../../../config/config.service.js';
import {
  set,
  revokeTokenKey,
  deleteKey,
  keys,
  baseRevokeTokenKey,
} from "../../common/services/redis.service.js";


const createRevokToken = async ({userId, jti, ttl}) => {
    await set({
    key: revokeTokenKey({ userId, jti }),
    value: jti,
    ttl
  });
  return;
}

export const logout = async (user, flag, { jti, iat, sub}) => {
  let status = 200;
  switch (flag) {
    case logoutEnum.All:
      user.changeCredentialsTime = new Date();
      await user.save();
      await deleteKey(await keys(baseRevokeTokenKey(sub)));
      // await deleteMany({ model: tokenModel, filter: { userId: user._id } });

      break;
    default:
      // await create({
      //   model: tokenModel,
      //   data: {
      //     userId: user._id,
      //     jti,
      //     expiresIn: new Date((iat + REFRESH_TOKEN_EXPIRES_IN) * 1000),
      //   },
      // });
    
      await createRevokToken({
        userId: sub,
        jti,
        ttl: iat + REFRESH_TOKEN_EXPIRES_IN,
      });

      status = 201;
      break;
  }

  return status;
};

export const updatePassword = async ({ oldPassword, password }, user, issuer) => {
  if (
    (!await compareHash({ plainText: oldPassword, cipherText: user.password }))
  ) {
    throw ConflictException({ message: "Invalid old password" });
  }


  for (const hash of user.oldPassword || []) {
    if ((await compareHash({ plainText: password, cipherText: hash }))) {
      throw ConflictException({
        message:
          "this password is already used before please enter value don,t used",
      });
    }
  }


  console.log(user.oldPassword.push(user.password));

  user.oldPassword.push(user.password);

  user.password = await generateHash({ plainText: password });
  user.changeCredentialsTime = new Date();
  await user.save();

  await deleteKey(await keys({key: baseRevokeTokenKey(user._id)}))

  return await createLoginCredentials(user, issuer);
};

export const profileImage = async ( file,user) => {
  user.profilePicture = file.finalPath;
  await user.save()
  return user;
};

export const profileCoverImage = async (files, user) => {
  user.coverProfilePicture = files.map(files => files.finalPath)
  await user.save();
  return user;
};

export const profile = async (user) => {
  return user;
};

export const shareProfile = async (userId) => {
  const account = await findOne({
    model: UserModel, filter: {_id: userId}, select: "-password"
  })
  if (!account) {
    throw NotFoundException({message: "Invalid shared account"})
  }
  if (account.phone) {
    account.phone = await generateDecryption(account.phone)
  }
  return account
}

export const rotateToken = async (user, { sub, jti, iat }, issuer) => {

  if ((iat + ACCESS_TOKEN_EXPIRES_IN) * 1000 >= Date.now() + (30000) ) {
    throw ConflictException({message: 'current access token still valid'})
  }

  await createRevokToken({
    userId: sub,
    jti,
    ttl: iat + REFRESH_TOKEN_EXPIRES_IN,
  })

  return createLoginCredentials(user, issuer);
};