import  jwt  from 'jsonwebtoken';
import * as DBService from "../../DB/db.service.js";
export const signaturesLevelEnum = {bearer:"Bearer", system:"System"};
export const tokenTypeEnum = {access:"access", refresh:"refresh"};
export const logoutEnum = {signoutFromAll:"signoutFromAll", signout:"signout", stayLoggedIn:"stayLoggedIn"}
import { roleEnum, UserModel } from './../../DB/models/User.model.js';
import { nanoid } from 'nanoid';
import { TokenModel } from '../../DB/models/Token.model.js';



export const generateToken = async ({payload={}, secret = process.env.ACCESS_TOKEN_USER_SIGNATURE  ,
    options={expiresIn:Number(process.env.ACCESS_TOKEN_EXPIRES_IN || 1800)}}={})=>{
    return jwt.sign(payload, secret, options)
}



export const verifyToken = async ({ token = "", secret = process.env.ACCESS_TOKEN_USER_SIGNATURE } = {}) => {
  try {
    return jwt.verify(token, secret);
  } catch (error) {
    throw new Error("Invalid Token Signature");
  }
};


export const  getSignatures = async({signaturesLevel = signaturesLevelEnum.bearer }={}) =>{
    let signatures = { accessSignature: undefined, refreshSignatures: undefined };

    switch (signaturesLevel) {
      case signaturesLevelEnum.system:
        signatures.accessSignature = process.env.ACCESS_TOKEN_SYSTEM_SIGNATURE;
        signatures.refreshSignatures = process.env.REFRESH_TOKEN_SYSTEM_SIGNATURE;
        break;
      default:
         signatures.accessSignature = process.env.ACCESS_TOKEN_USER_SIGNATURE;
        signatures.refreshSignatures = process.env.REFRESH_TOKEN_USER_SIGNATURE;
        break;
    }

    return signatures
}



export const decodedToken = async({next, authorization="", tokenType = tokenTypeEnum.access}={}) =>{
// console.log(authorization);
console.log(authorization?.split(" ") || []);

const [bearer, token] = authorization?.split(" ") || []
// console.log({ bearer, token });

    if (!bearer || !token) {
      return next(new Error("Missing Token Parts", {cause: 401}));
    }
  let signatures = await getSignatures({signaturesLevel:bearer})

    const decoded = await verifyToken({ token, secret: tokenType === tokenTypeEnum.access ? signatures.accessSignature : signatures.refreshSignatures 
    });
    // console.log(decoded);
    if (decoded.jti && await DBService.findOne({model:TokenModel, filter:{jti:decoded.jti}})) {   // logout
      return next(new Error('In-valid Login Credentials ', {cause: 401}))
    }

    if (decoded.type !== tokenType) {
  return next(new Error("Token Type Mismatch", { cause: 400 }));
}
    const user = await DBService.findById({
      model: UserModel,
      id: decoded._id,
    });
    if (!user) {
      return next(new Error("Not Register Account", { cause: 404 }));
    }

    if (user.changeCredentialsTime?.getTime() > decoded.iat * 1000) {
      return next(new Error("in-valid Login Credentials ", {cause: 401}))
    }
    
    return {user, decoded};
}





export const generateLoginCredentials = async({ user }={}) =>{

  
    let signatures = await getSignatures({
      signaturesLevel:
        user.role != roleEnum.user
          ? signaturesLevelEnum.system
          : signaturesLevelEnum.bearer,
    });
    const jwtid = nanoid()
    
    const access_token = await generateToken({
      payload: { _id: user._id, role: user.role, type: "access" },
      secret: signatures.accessSignature,
      options: { expiresIn: "1h", jwtid },

    });
  
    const refresh_token = await generateToken({
      payload: { _id: user._id, type: "refresh" },
      secret: signatures.refreshSignatures,
      options: { expiresIn: "7d", jwtid },
    });
    
    return {access_token, refresh_token}


}

export const createRevokeToken = async({ req }={})=>{
     await DBService.create({
      model:TokenModel,
      data:[{
        jti:req.decoded.jti,
        expiresIn: req.decoded.iat + Number(process.env.REFRESH_TOKEN_EXPIRES_IN),
        userId: req.decoded._id
      }]
      })
      return true
}