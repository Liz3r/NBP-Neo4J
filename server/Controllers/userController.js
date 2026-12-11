import * as userService from '../Services/userService'
import errorCodes from '../Constants/errorCodes';

const app = express();

app.use(cors({
    origin: 'http://localhost:3000',
    credentials: true
}));
app.use(cookieParser());
app.use(bodyParser.urlencoded({
    extended: true
}));
app.use(bodyParser.json());

app.post('/register', async (req, res) =>{
    const {username, email, password} = req.body

    console.log(username, email, password);

    if(!username || !email || !password)
        return res.status(404).send({message: "Missing required fields"});
    
    try{
        const resp = userService.register(username, email, password);
        if(resp.success === true){
            const data = resp.data;
            res.status(201).send({message: `User ${data.username} registred`});
        }else if(resp.success === false){
            if(resp.error.code === errorCodes.USER_ALREADY_EXISTS){
                return res.status(409).send({message: resp.error.message});
            }
            return res.status(500).send({message: 'Unhandled error'});
        }
    }catch (error) {
        console.error(error);
        res.status(500).send({ message: 'Internal server error' });
    }
})


app.post('/login', async (req,res) => {
    const {email, password} = req.body

    console.log("data: ", email, password, req.body, process.env.JWT_SECRET_KEY)

    if(!email || !password)
        return res.status(404).send({message: "Missing required fields"});

    try {
        const result = await userService.login(email, password);

        if(result.success !== true){
            if(result.error.code === errorCodes.USER_NOT_FOUND){
                return res.status(401).send({message: result.error.message});
            }
            if(result.error.code === errorCodes.WRONG_PASSWORD){
                return res.status(401).send({message: result.error.message});
            }
        }
        
        const data = result.data;
        res.cookie('jwt',token, {
            httpOnly: true,
            maxAge: 60*60*1000,
            sameSite: 'lax'
        });

        return res.status(200).send({username: data.user.username, email: data.user.email});
    }
    catch (error) {
        console.error(error);
        res.status(500).send({ message: 'Internal server error' });
    }
    finally {
        await session.close();
    }
})