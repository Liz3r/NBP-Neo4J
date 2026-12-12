import driver from '../Configure/ConfigureDB.js';
import { toUser } from '../Mapping/userMapper.js';


export async function registerUser(username, email, passwordHash){

    const session = driver.session();

    try {
        //will violate user uniqueness constraints and throw error if user exists (handled in service)
        const result = await session.run(
            `create (u:User { 
                    email: $email
                    username: $username, 
                    password: $passwordHash
                })
            return u;`
            , {username, email, passwordHash});
        
        const resp = result.records.map(toUser)

        return resp[0];
    } finally {
        await session.close();
    }
}

export async function getUser(email){
    const session = driver.session();

    try {
        const result = await session.run(`
            match (u:User {email: $email})
            return u;`
            , {email});

        const resp = result.records.map(toUser) 

        if(resp.length < 1)
            return null

        return resp[0];
    } finally {
        await session.close();
    }
}