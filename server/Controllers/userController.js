import * as userService from '../Services/userService.js'
import errorCodes from '../Constants/errorCodes.js';

export async function register(req, res) {
    const {username, email, password} = req.body

    console.log(username, email, password);

    if(!username || !email || !password)
        return res.status(404).send({message: "Missing required fields"});
    
    try{
        const resp = userService.register(username, email, password);
        if(resp.success === true){
            const data = resp.data;
            return res.status(201).send({message: `User ${data.username} registred`});
        }else if(resp.success === false){
            if(resp.error.code === errorCodes.USER_ALREADY_EXISTS){
                return res.status(409).send({message: resp.error.message});
            }
        }
        return res.status(500).send({message: 'Unhandled error'});
    }catch (error) {
        console.error(error);
        res.status(500).send({ message: 'Internal server error' });
    }
}

export async function login(req, res) {
    const {email, password} = req.body

    console.log("data: ", email, password, req.body, process.env.JWT_SECRET_KEY)

    if(!email || !password)
        return res.status(404).send({message: "Missing required fields"});

    try {
        const result = await userService.login(email, password);

        if(result.success === false){
            if(result.error.code === errorCodes.USER_NOT_FOUND){
                return res.status(401).send({message: result.error.message});
            }
            if(result.error.code === errorCodes.WRONG_PASSWORD){
                return res.status(401).send({message: result.error.message});
            }
        }else if(result.success === true){
            const data = result.data;
            console.log("got token: ", data.token);
            res.cookie('jwt', data.token, {
                httpOnly: true,
                maxAge: 60*60*1000,
                sameSite: 'lax'
            });
    
            return res.status(200).send({username: data.user.username, email: data.user.email});
        }

        return res.status(500).send({message: 'Unhandled error'});
    }
    catch (error) {
        console.error(error);
        return res.status(500).send({ message: 'Internal server error' });
    }
}