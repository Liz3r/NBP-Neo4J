import errorCodes from '../Constants/errorCodes.js';
import { verifyToken } from '../Middleware/authMiddleware.js';
import * as movieRepo from '../Repository/movieRepository.js'
import driver from '../Configure/ConfigureDB.js';

export async function getMovieDetails(req, res) {
    const movieId = req.params.id;
    const userId = req.userId;

    if(!userId || !movieId)
        return res.status(400).send({message: 'Invalid input'});

    try{
    
        const result = await movieRepo.getMovieDetails(userId, movieId);

        if(result.success === false){
            if(result.error.code === errorCodes.NO_DATA_FOUND){
                return res.status(404).send(result.error.message);
            }
        }else if(result.success === true){
            const movieDetails = result.data;
            return res.status(200).send(movieDetails);
        }
        
        return res.status(500).send({message: 'Unhandled error'});
    }
    catch (error) {
        console.error(error);
        return res.status(500).send({ message: 'Internal server error' });
    }
}

export async function getMoviesBySearch(req, res) {
    const search = req.params.search;

    if(!search || search === '')
        return res.status(400).send({message: 'Invalid input'});
    try {
        const moviesList = await movieRepo.searchMovies(search);
        return res.status(200).send(moviesList);
    }
    catch (error) {
        console.error(error);
        return res.status(500).send({ message: 'Internal server error' });
    }
}

export async function getMoviesWithActor(req, res) {
    const actor = req.params.actor;

    if(!actor)
        return res.status(400).send({message: 'Invalid input'});

    try {
        const moviesList = await movieRepo.getMoviesWithActor(actor);
        return res.status(200).send(moviesList);
    }
    catch (error) {
        console.error(error);
        return res.status(500).send({ message: 'Internal server error' });
    }
}

export async function getMoviesByDirector(req, res) {
    const director = req.params.director;

    if(!director)
        return res.status(400).send({message: 'Invalid input'});

    try {
        const moviesList = await movieRepo.getMoviesDirectedBy(director);
        return res.status(200).send(moviesList);
    }
    catch (error) {
        console.error(error);
        return res.status(500).send({ message: 'Internal server error' });
    }
}

export async function getMovies(req, res) {
    try {
        const moviesList = await movieRepo.getMoviesFrontpage();
        console.log("movies: ", moviesList);
        return res.status(200).send(moviesList);
    }
    catch (error) {
        console.error(error);
        return res.status(500).send({ message: 'Internal server error' });
    }
}

export async function getRecommendedMovies(req, res) {
    const userId = req.userId;
    if(!userId)
        return res.status(400).send({message: 'Invalid input'});

    try {
        const moviesList = await movieRepo.getMovieRecommendations(userId)
        res.status(200).send(moviesList);
    }
    catch (error) {
        console.error(error);
        res.status(500).send({ message: 'Internal server error' });
    }
}

export async function rateMovie(req, res) {
    const userId = req.userId;
    const {movieId, rating} = req.body
    console.log("rating movie: ", movieId, rating)

    if(!movieId || !rating)
        res.status(400).send({message: 'invalid parameters'});

    const session = driver.session();

    try {    
        const result = await movieRepo.rateMovie(userId, movieId, rating);
        if(result){
            res.status(200).send({message: "Rating added"});
        }
    }
    catch (error) {
        console.error(error);
        res.status(500).send({ message: 'Internal server error' });
    }
    finally {
        await session.close();
    }
}

export async function addMovies(req, res) {
    console.log(req.body);
    const result = await addMovies(req.body);
    return res.status(result.status).send(result.results);
}
