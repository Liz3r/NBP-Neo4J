import * as movieRepo from '../Repository/movieRepository.js'
import driver from "../Configure/ConfigureDB.js";

export async function addMovies(movies){

    const moviesList = Array.isArray(movies)? movies : [movies];
    const results = []
    
    const session = driver.session();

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