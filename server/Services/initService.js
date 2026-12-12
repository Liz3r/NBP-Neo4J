import * as movieRepo from '../Repository/movieRepository.js'
import driver from '../Configure/ConfigureDB.js';
import { readFile } from 'fs/promises';
import { addMovies } from './movieService.js';

async function seedData(){
    try{
        const filePath = new URL("./databaseInitData.json", import.meta.url);
        const rawData = await readFile(filePath, 'utf-8');
        const parseData = JSON.parse(rawData);
        console.log("Parsed movies count: ", parseData.length);



        const res = await addMovies(parseData);
        // for(let m of res.results){
        //     //m.movieId
        // }
    }catch(err){
        console.log(err);
        throw err;
    }
}

export async function initDatabase(){
    
    const session = driver.session();
    try{
        await movieRepo.configureConstraints(session);
        console.log('Database constraints initialized.');

        
    }catch(error){
        console.log("Failed to initialize database: ", error);
        throw error;
    }finally{
        await session.close();
    }
    
    //seedData();
    console.log('DB populated');
}