import * as userRepo from '../Repository/userRepository.js';
import errorCodes from '../Constants/errorCodes.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken'
import { Neo4jError } from 'neo4j-driver';


export async function register(username, email, password){
    
    const passwordHash = await bcrypt.hash(password, 10);
    
    try {
        const user = await userRepo.registerUser(username, email, passwordHash);
    
        if(user){
            return {
                success: true,
                data: user
            }
        }
    } catch (err) {
        if(err instanceof Neo4jError){
            if(err.code === 'Neo.ClientError.Schema.ConstraintValidationFailed'){
                return {
                    success: false,
                    error: {
                        code: errorCodes.USER_ALREADY_EXISTS,
                        message: "Email or username already in use."
                    }
                }
            }
        }
        throw err;
    }
}

export async function login(email, password){
    
    const user = await userRepo.getUser(email);
    if(user === null || user === undefined){
        return {
            success: false,
            error: {
                code: errorCodes.USER_NOT_FOUND,
                message: 'Could not find user with given email.'
            }
        }
    }

    const passwordMatches = await bcrypt.compare(password, user.password);
    if(passwordMatches !== true){
        return {
            success: false,
            error: {
                code: errorCodes.WRONG_PASSWORD,
                message: 'Wrong password'
            }
        }
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET_KEY);

    return {
        success: true,
        data: {
            user: user,
            token: token
        }
    }
}

