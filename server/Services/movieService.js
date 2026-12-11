import * as movieRepo from '../Repository/movieRepository'
import driver from "../Configure/ConfigureDB";



async function seedData(session){
    try{
        const filePath = new URL("./databaseInitData.json", import.meta.url);
        const rawData = await readFile(filePath, 'utf-8');
        const parseData = JSON.parse(rawData);
        console.log("parsed movies data count: ", parseData.length);



        const res = await addMovies(parseData);
        for(let m of res.results){
            //m.movieId
        }
    }catch(err){
        console.log(err);
        throw err;
    }
}

async function initDatabase(){
    const session = driver.session();
    
    try{
        movieRepo.configureConstraints(session);

        seedData(session);

        console.log('Database constraints initialized.');
    }catch(error){
        console.log("Failed to initialize database: ", error);
        throw error;
    }finally{
        await session.close();
    }

}

function isValidMovieData(data){

    if(data === null || typeof data !== 'object' || Array.isArray(data))
        return false;

    const requiredFields = [
            'title',
            'year',
            'genre',
            'rating',
            'imgSource',
            'description',
            'director',
            'actors'
        ];

    const isValid = requiredFields.every(key =>
        data[key] !== undefined &&
        data[key] !== null &&
        data[key] !== ''
    );

    if(!Array.isArray(data.actors)) 
        return false;

    if(data.actors.length === 0) 
        return false;

    return isValid;
}

async function addMovies(movies){

    const moviesList = Array.isArray(movies)? movies : [movies];
    const session = driver.session();
    const results = []

    try{
        for(const movie of moviesList){
            results.push(await movieRepo.addMovie(session, movie));
        }
        
        const addedCount = results.filter((r) => r.success).length
        return {
            status: addedCount === moviesList.length? 200 :
                addedCount === 0? 400 : 207,
            results
        }
    }finally{
        await session.close();
    }
}