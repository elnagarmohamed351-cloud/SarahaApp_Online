import { tokenTypeEnum } from "../common/enums/index.js";
import { BadRequestException, decodeToken, ForbiddenException, UnauthorizedException } from "../common/utils/index.js";
import { login } from "./../modules/auth/auth.service.js";



export const authentication = (tokenType = tokenTypeEnum.Access) => {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader) {
        throw UnauthorizedException({
          message: "missing authorization header",
        });
      }

      const [schema, credentials] = authHeader.split(" ");

      if (!schema || !credentials) {
        throw UnauthorizedException({
          message: "invalid authorization format",
        });
      }

      switch (schema) {
        case "Basic": {
          const [email, password] = Buffer.from(credentials, "base64")
            .toString()
            .split(":");

          await login({ email, password }, `${req.protocol}://${req.host}`);
          break;
        }

        case "Bearer": {
          const { user, decoded } = await decodeToken({
            token: credentials,
            tokenType,
          });

          req.user = user;
          req.decoded = decoded;
          break;
        }

        default:
          throw BadRequestException({
            message: "unsupported authentication schema",
          });
      }

      next();
    } catch (err) {
      next(err);
    }
  };
};


export const authorization = ( accessRoles = [] ) => {
  return async (req, res, next) => {
    
    if (!accessRoles.includes(req.user.role)) {
      throw ForbiddenException({message: "not authorized account"})
    }
    next();
  };
};