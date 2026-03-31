import { model } from "mongoose";
import { SALT_ROUND } from "../../../config/config.service.js";
import {
  compareHash,
  createLoginCredentials,
  generateEncryption,
  generateHash,
} from "../../common/utils/index.js";
import { UserModel, findOne, findOneAndUpdate } from "./../../DB/index.js";
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "./../../common/utils/response/error.response.js";
import { genSalt } from "bcrypt";
// import { HashApproatchEnum } from './../../common/enums/security.enum.js';
import { OAuth2Client } from "google-auth-library";
import { ProviderEnum } from "../../common/enums/user.enum.js";
import { createNumberOtp } from './../../common/utils/otp.js';
import { sendEmail } from './../../common/utils/email/send.email.js';
import {
  get,
  incr,
  blockOtpKey,
  maxAttemptOtpKey,
  otpKey,
  set,
  ttl,
  deleteKey,
  keys,
  baseRevokeTokenKey,
} from "../../common/services/redis.service.js";
import { emailTemplate } from './../../common/utils/email/template.email.js';
import { EmailEnum } from './../../common/enums/email.enum.js';
import { emailEvent } from './../../common/utils/email/event.email.js';


const sendEmailOtp = async ({email, subject, title} = {}) => {
  const isBlockedTtl = await ttl({ key: blockOtpKey({ email, subject }) });
  if (isBlockedTtl > 0) {
    throw BadRequestException({
      message: `sorry we can not request new otp while are blocked try again after ${isBlockedTtl}`,
    });
  }
  // ==========
  const remainingOtpTtl = await ttl({ key: otpKey({ email, subject }) });
  if (remainingOtpTtl > 0) {
    throw BadRequestException({
      message: `sorry we can not request new otp you until finish current otp after ${remainingOtpTtl}`,
    });
  }
  // ========
  const maxTrial = await get({ key: maxAttemptOtpKey({ email, subject }) });
  if (maxTrial >= 3) {
    await set({
      key: blockOtpKey({ email, subject }),
      value: 1,
      ttl: 420,
    });
    throw BadRequestException({ message: `you have reached the max trial ` });
  }
  // ========
  const code = await createNumberOtp();
  await set({
    key: otpKey({ email, subject }),
    value: await generateHash({ plainText: `${code}` }),
    ttl: 7 * 60,
  });


  emailEvent.emit("sendEmail", async () => {
    await sendEmail({
      to: email,
      subject,
      html: emailTemplate({ code, title }),
    });
    await incr({ key: maxAttemptOtpKey({ email, subject }) });
  });

  
}


export const signup = async (inputs) => {
  const { firstName, lastName, email, password, phone } = inputs;
  const checkUserExist = await findOne({
    model: UserModel,
    filter: { email },
  });
  if (checkUserExist) {
    throw ConflictException({ message: "Email Exist" });
  }
  const salt = await genSalt(SALT_ROUND, "a");
  const [user] = await UserModel.create([
    {
      firstName,
      lastName,
      email,
      password: await generateHash({
        plainText: password,
      }),
      phone: await generateEncryption(phone),
    },
  ]);



  await sendEmailOtp({ email, subject: EmailEnum.confirmEmail, title: "Verify Email" });

  return user;
};




export const confirmEmail = async (inputs) => {
  const { email, otp } = inputs;
  const account = await findOne({
    model: UserModel,
    filter: { email, 
      // confirmEmail: { $exists: false }, 
      provider: ProviderEnum.System },
  });


  if (!account) {
    throw NotFoundException({ message: "Account not found" });
  }

  if (account.confirmEmail) {
    throw ConflictException({ message: "Email already confirmed" });
  }
  
  const hashOtp = await get({ key: otpKey({email, subject: EmailEnum.confirmEmail}) });
  if (!hashOtp) {
    throw NotFoundException({message: "Expired Otp"})
  }

  if (!await compareHash({plainText: otp, cipherText: hashOtp})) {
    throw ConflictException({message: "Invalid Otp"})
  }

  account.confirmEmail = new Date();
  await account.save()


  await deleteKey(await keys(otpKey({email, subject: EmailEnum.confirmEmail})))

  return;
};

export const resendconfirmEmail = async (inputs) => {
  const { email, otp } = inputs;
  const account = await findOne({
    model: UserModel,
    filter: {
      email,
      // confirmEmail: { $exists: false },
      provider: ProviderEnum.System,
    },
  });

  if (!account) {
    throw NotFoundException({ message: "Account not found" });
  }

  
  await sendEmailOtp({
    email,
    subject: EmailEnum.confirmEmail,
    title: "Verify Email",
  });
  

  return;
};

export const requestForgotPassword = async (inputs) => {
  const { email } = inputs;
  const account = await findOne({
    model: UserModel,
    filter: {
      email,
      confirmEmail: { $exists: true },
      provider: ProviderEnum.System,
    },
  });

  if (!account) {
    throw NotFoundException({ message: "Account not found" });
  }

  await sendEmailOtp({
    email,
    subject: EmailEnum.forgotPassword,
    title: "reset code",
  });

  return;
};

export const verifyForgotPassword = async (inputs) => {
  const { email, otp } = inputs;
  
  const hashOtp = await get({key: otpKey({email, subject: EmailEnum.forgotPassword})})
  if (!hashOtp) {
    throw NotFoundException({message: 'Expired Otp'})
  }

  if (! await compareHash({plainText: otp, cipherText: hashOtp})) {
    throw ConflictException({message: 'invalid otp'})
  }
  return;
};

export const resetForgotPasswordCode = async (inputs) => {
  const { email, otp, password } = inputs;

  await verifyForgotPassword({email, otp})

  const user = await findOneAndUpdate({
    model: UserModel,
    filter: {
      email,
      confirmEmail: { $exists: true },
      provider: ProviderEnum.System,
    },
    update: {
      password: await generateHash({ plainText: password }),
      changeCredentialsTime: new Date()
    },
  });

  if (!user) {
    throw NotFoundException({message: "account not exist"})
  }


  const tokenKeys = await keys({ key: baseRevokeTokenKey(user._id) });
  const otpKeys = await keys({key: otpKey({email, subject: EmailEnum.forgotPassword})})

  await deleteKey( {...tokenKeys, ...otpKeys});
  


  return;
};

export const login = async (inputs, issuer) => {
  const { email, password } = inputs;
  const user = await findOne({
    model: UserModel,
    filter: { email, provider: ProviderEnum.System, confirmEmail: { $exists: true } },
    options: { lean: true },
  });
  if (!user) {
    throw NotFoundException({ message: "invalid login credentials" });
  }

  if (
    !(await compareHash({ plainText: password, cipherText: user.password }))
  ) {
    throw NotFoundException({ message: "invalid login credentials" });
  }

  return createLoginCredentials(user, issuer);
};

const verifyGoogleAccount = async (idToken) => {
  const client = new OAuth2Client();
  const ticket = await client.verifyIdToken({
    idToken,
    audience:
      "752169709949-rgekf8uaujd3a9solju07mpfdh9f2q54.apps.googleusercontent.com", // Specify the WEB_CLIENT_ID of the app that accesses the backend
    // Or, if multiple clients access the backend:
    //[WEB_CLIENT_ID_1, WEB_CLIENT_ID_2, WEB_CLIENT_ID_3]
  });
  const payload = ticket.getPayload();
  if (!payload?.email_verified) {
    throw BadRequestException({ message: "fail to verify by google" });
  }
  return payload;
};

export const signupWithGmail = async (idToken, issuer) => {
  const payload = await verifyGoogleAccount(idToken);
  console.log(payload);

  const checkExist = await findOne({
    model: UserModel,
    filter: { email: payload.email },
  });
  if (checkExist) {
    if (checkExist.provider != ProviderEnum.Google) {
      throw ConflictException({ message: "invalid login provider" });
    }
    return {
      status: 200,
      credentials: await loginWithGmail(idToken, issuer),
    };
    
  }

  const user = await UserModel.create({
    firstName: payload.given_name,
    lastName: payload.family_name,
    email: payload.email,
    profilePicture: payload.picture,
    confirmEmail: new Date(),
    provider: ProviderEnum.Google,
  });

  return {
    status: 201,
    credentials: await createLoginCredentials(user, issuer),
  };
};

export const loginWithGmail = async (idToken, issuer) => {
  const payload = await verifyGoogleAccount(idToken);
  console.log(payload);

  const user = await findOne({
    model: UserModel,
    filter: { email: payload.email, provider:ProviderEnum.Google },
  });
  if (!user) {
    throw NotFoundException({message: 'not register account'})
  }


  return await createLoginCredentials(user, issuer)
};