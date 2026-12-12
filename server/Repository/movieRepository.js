import driver from '../Configure/ConfigureDB.js';
import errorCodes from '../Constants/errorCodes.js';
import { toMovie, toMovieDetails } from '../Mapping/movieMapper.js';


export async function configureConstraints(session) {
    
    await session.run(`
        CREATE CONSTRAINT user_email_unique IF NOT EXISTS
        FOR (u:User)
        REQUIRE u.email IS UNIQUE
    `);

    await session.run(`
        CREATE CONSTRAINT user_username_unique IF NOT EXISTS
        FOR (u:User)
        REQUIRE u.username IS UNIQUE
    `);

    await session.run(`
        CREATE CONSTRAINT movie_title_unique IF NOT EXISTS
        FOR (m:Movie)
        REQUIRE m.title IS UNIQUE
    `);

    await session.run(`
        CREATE CONSTRAINT actor_name_unique IF NOT EXISTS
        FOR (a:Actor)
        REQUIRE a.name IS UNIQUE
    `);
}

export async function searchMovies(search){
    
    const session = driver.session();

    try {
        const result = await session.run(`
            match (m:Movie) 
            where toLower(m.title) contains toLower($search) 
            return m;`
            , {search});
        const moviesList = result.records.map(toMovie)
    
        return moviesList
    }finally {
        await session.close();
    }
}

export async function getMoviesWithActor(actor){

    const session = driver.session();

    try {
        const result = await session.run(`
            match (a:Actor {name: $actor}) 
            match (m:Movie)-[:HAS_ACTOR]->(a) 
            return m;`
            , {actor});
    
        const moviesList = result.records.map(toMovie)
    
        return moviesList
    } finally {
        await session.close();
    }
}

export async function getMoviesDirectedBy(director){

    const session = driver.session();

    try {
        const result = await session.run(`
            match (d:Director {name: $director}) 
            match (m:Movie)-[:DIRECTED_BY]->(d) 
            return m;`
            , {director});
    
        const moviesList = result.records.map(toMovie)
    
        return moviesList
    } finally {
        await session.close();
    }
}

export async function getMoviesFrontpage(){

    const session = driver.session();

    try {
        const result = await session.run(`
            match (m:Movie) limit 25 
            return m;`);
    
        const moviesList = result.records.map(toMovie)
    
        return moviesList
    } finally {
        await session.close();
    }
}

export async function getMovieRecommendations(userId) {

    const session = driver.session();

    try {
        const recommendationsQuery = `
                match (u:User) limit 2 with count(u) as userCount where userCount > 1 
                match (u:User) where elementId(u)=$userId 
                match (u)-[r1:RATED]->(m:Movie)<-[r2:RATED]-(otherUser:User) 
                with otherUser as other, u as user, SUM(TOFLOAT(abs(r1.rating - r2.rating))) as RatingDiffSum, count(*) as CommonRatingsCount
                with other, user, RatingDiffSum/CommonRatingsCount + 0.2*CommonRatingsCount as Score
                order by Score desc
                match (other)-[r:RATED]->(m:Movie) 
                where r.rating > 6 and not (user)-[:RATED]->(m)
                return m;
            `
        const result = await session.run(recommendationsQuery, {userId});
    
        const moviesList = result.records.map(toMovie)
    
        return moviesList
    } finally {
        await session.close();
    }
}

export async function rateMovie(userId, movieId, rating) {

    const session = driver.session();

    try {
        const result = await session.run(`
            match (u:User) where elementId(u) = $userId
            match (m:Movie) where elementId(m) = $movieId
            merge (u)-[r:RATED]->(m) set r.rating = $rating 
            return r;`,
            {userId, movieId, rating});
    
        return result;
    } finally {
        await session.close();
    }
}


export async function addMovie(session, data, writeMovieId){
    
    const query = 
        `merge (m:Movie { title: $title, year: $year, genre: $genre })
        set m.rating=$rating,
            m.imgSource=$imgSource,
            m.description=$description
        merge (d:Director {name: $director}) 
        merge (d)-[:DIRECTED]->(m)
        merge (m)-[:DIRECTED_BY]->(d)
        with m unwind $actors as actorName
            merge (a:Actor {name: actorName})
            merge (m)-[:HAS_ACTOR]->(a)
            merge (a)-[:ACTED_IN]->(m)
        return distinct m;`;

        
    const addResult = await session.run(query, data);
    if(addResult.records.length !== 0){
        return {
            title: data.title,
            success: true,
            message: `Movie ${data.title} added`,
            movieId: writeMovieId? addResult.records[0].get('m').elementId : undefined
        };
    }

    return {
        title: data.title,
        success: false, 
        message: 'Error while adding movie'
    }; 
}

export async function getMovieDetails(userId, movieId) {
    
    const session = driver.session();

    try {
        const query = `
            match (d:Director)<-[db:DIRECTED_BY]-(m:Movie)-[ha:HAS_ACTOR]->(a:Actor) 
            where elementId(m)=$movieId
            with d,db,m,ha,a
            optional match (u:User)-[r:RATED]->(m)
            where elementId(u)=$userId
            return m as movie, collect(a) as actorsList, d as director, r.rating as rating;
        `
        const result = await session.run(query, {movieId, userId});
    
        if(result.records.length < 1)
            return {
                success: false,
                error: {
                    code: errorCodes.NO_DATA_FOUND,
                    message: 'No data found.'
                }
            }

        const movieDetails = toMovieDetails(result.records[0]);

        return {
            success: true,
            data: movieDetails
        }
        
    } finally {
        await session.close();
    }
}