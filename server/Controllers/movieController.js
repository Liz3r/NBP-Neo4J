import { verifyToken } from '../Middleware/authMiddleware';
import * as movieRepo from '../Repository/movieRepository'

app.get("/getMovieDetails/:id", verifyToken, async (req,res) =>{
    const movieId = req.params.id;
    const userId = req.userId;
    console.log("data: ", userId, movieId)
    var ratingRelationExists;
    var rating;

    const session = driver.session();


    try {
        const userExistsResult = await session.run(`return exists{match (u:User) where elementId(u)=$userId};`, {userId});
    
        const userExists = userExistsResult.records[0].get(0);
        if(!userExists){
            res.status(404).send({message: 'User not found'});
            return;
        }

        const movieResult = await session.run(`
        optional match (m:Movie) where elementId(m)=$movieId
        optional match (m)-[:DIRECTED_BY]->(d:Director)
        optional match (m)-[:HAS_ACTOR]->(a:Actor) 
        return m,d.name,collect(a.name);`, 
        {movieId});

        if(!movieResult.records[0].get(0) || !movieResult.records[0].get(1) || !movieResult.records[0].get(2)){
            res.status(404).send({message: 'Movie not found'});
            return;
        }

        const movie = {
            ...movieResult.records[0].get(0).properties, 
            id: movieResult.records[0].get(0).elementId, 
            director: movieResult.records[0].get(1), 
            actors: movieResult.records[0].get(2)
        };

        const relationTypeExistsResult = await session.run(`return exists{ ()-[r:RATED]->()};`);
        const relationTypeExists = relationTypeExistsResult.records[0].get(0);

        if(!relationTypeExists){
            ratingRelationExists = false;
        }else{
            const relatonResult = await session.run(`
            match (m:Movie) where elementId(m)=$movieId
            match (u:User) where elementId(u)=$userId
            optional match (u)-[r:RATED]->(m) 
            return r;`,
            {movieId, userId});

            const relation = relatonResult.records[0].get(0);
            if(!relation){
                ratingRelationExists = false;
                rating = 0;
            }else{
                ratingRelationExists = true;
                rating = relation.properties.rating;
            }
            
        }
        res.status(200).send({movie: movie, userRated: ratingRelationExists, userRating: rating});
        
    }
    catch (error) {
        console.error(error);
        res.status(500).send({ message: 'Internal server error' });
    }
    finally {
        await session.close();
    }
})

app.get("/getMoviesBySearch/:search", verifyToken, async (req,res)=>{
    const search = req.params.search;

    if(!search || search === '')
        return res.status(400).send({message: 'Invalid input'});
    try {
        const moviesList = movieRepo.searchMovies(search);
        res.status(200).send(moviesList);
    }
    catch (error) {
        console.error(error);
        res.status(500).send({ message: 'Internal server error' });
    }
})

app.get("/getMoviesWithActor/:actor", verifyToken, async (req,res)=>{
    const actor = req.params.actor;

    if(!actor)
        return res.status(400).send({message: 'Invalid input'});

    try {
        const moviesList = movieRepo.getMoviesWithActor(actor);
        res.status(200).send(moviesList);
    }
    catch (error) {
        console.error(error);
        res.status(500).send({ message: 'Internal server error' });
    }
})

app.get("/getMoviesByDirector/:director", verifyToken, async (req,res)=>{
    const director = req.params.director;

    if(!director)
        return res.status(400).send({message: 'Invalid input'});

    try {
        const moviesList = movieRepo.getMoviesDirectedBy(director);
        res.status(200).send(moviesList);
    }
    catch (error) {
        console.error(error);
        res.status(500).send({ message: 'Internal server error' });
    }
})

app.get("/getMovies", verifyToken, async (req,res)=>{
    try {
        const moviesList = movieRepo.getMoviesFrontpage();
        res.status(200).send(moviesList);
    }
    catch (error) {
        console.error(error);
        res.status(500).send({ message: 'Internal server error' });
    }
})


app.get("/getRecommendedMovies", verifyToken, async (req,res) => {
    const userId = req.userId;
    if(!userId)
        return res.status(400).send({message: 'Invalid input'});

    try {
        const moviesList = movieRepo.getMovieRecommendations(userId)
        res.status(200).send(moviesList);
    }
    catch (error) {
        console.error(error);
        res.status(500).send({ message: 'Internal server error' });
    }
})

app.put("/rateMovie", verifyToken, async (req,res) => {
    const userId = req.userId;
    const {movieId, rating} = req.body
    console.log("rating movie: ", movieId, rating)

    if(!movieId || !rating)
        res.status(400).send({message: 'invalid parameters'});

    const session = driver.session();

    try {    
        const result = movieRepo.rateMovie(userId, movieId, rating);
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
})

app.post("/addMovies", verifyToken, async (req,res)=>{
    console.log(req.body);
    const result = await addMovies(req.body);
    return res.status(result.status).send(result.results);
})

