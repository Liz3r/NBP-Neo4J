import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import bodyParser from 'body-parser';
import { verifyToken } from './Middleware/authMiddleware.js';
import * as movieController from './Controllers/movieController.js'
import * as userController from './Controllers/userController.js'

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

app.post('/register', userController.register);
app.post('/login',  userController.login);

app.get("/getMovieDetails/:id", verifyToken, movieController.getMovieDetails);
app.get("/getMoviesBySearch/:search", verifyToken, movieController.getMoviesBySearch);
app.get("/getMoviesWithActor/:actor", verifyToken, movieController.getMoviesWithActor);
app.get("/getMoviesByDirector/:director", verifyToken, movieController.getMoviesByDirector);
app.get("/getMovies", verifyToken, movieController.getMovies);
app.get("/getRecommendedMovies", verifyToken, movieController.getRecommendedMovies);
app.put("/rateMovie", verifyToken, movieController.rateMovie);
app.post("/addMovies", verifyToken, movieController.addMovies);


export default app;