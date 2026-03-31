import crypto from 'node:crypto';
import { IV_LENGTH } from '../../../../config/config.service.js';
import { ENC_SECRET_KEY } from './../../../../config/config.service.js';


export const generateEncryption = async (plainText) => {
    const iv = crypto.randomBytes(IV_LENGTH)
    const cipherIv = crypto.createCipheriv("aes-256-cbc", ENC_SECRET_KEY, iv);
    let cipherText = cipherIv.update(plainText, 'utf-8', 'hex')
    cipherText += cipherIv.final('hex')
    console.log({iv, ivT:iv.toString('hex'), cipherIv, cipherText});
    return `${iv.toString("hex")}:${cipherText}`;
}


export const generateDecryption = async (cipherText) => {
    const [iv, encryptedData] = cipherText.split(":") || [];
    const ivLikeBinary = Buffer.from(iv, 'hex');
    let decipherIv = crypto.createDecipheriv("aes-256-cbc", ENC_SECRET_KEY, ivLikeBinary);
    let plainText = decipherIv.update(encryptedData, 'hex', 'utf-8');
    plainText += decipherIv.final('utf-8')
    console.log({iv, encryptedData, ivLikeBinary, decipherIv, plainText});
    return plainText;
}