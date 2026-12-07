const express = require('express');
const neo4j = require('neo4j-driver');
const bcrypt = require('bcrypt');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const cookie = require('cookie');
const cookieParser = require('cookie-parser');
const bodyParser = require('body-parser');
const request = require('request');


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

const driver = neo4j.driver(
    process.env.NEO4J_URI, 
    neo4j.auth.basic(
        process.env.NEO4J_USER, 
        process.env.NEO4J_PASSWORD
    )
);


app.post('/register/:username/:email/:password', async (req, res) =>{
    const username = req.params.username;
    const email = req.params.email;
    const password = req.params.password;
    var passwordHash;

    const session = driver.session();

    await bcrypt.genSalt(10).then(salt => {
        return bcrypt.hash(password, salt);
    }).then( hash => {
        passwordHash = hash;
        
    }).catch(err => {
        console.log(err);
    });


    const result = await session.run(`match (u:User {email: '${email}'}) return u;`);
    if(result.records.length === 0){
        console.log(result.records.length);
        const createResult = await session.run(`create (u:User {username: '${username}', email: '${email}', password: '${passwordHash}'}) return u;`);
        session.close();
        if(createResult.records.length !== 0){
            const props = createResult.records[0].get(0).properties;
            res.status(200).send({message: "User registred"});
        }
    }else{
        session.close();
        res.status(409).send({message: "User already exists"});
    }
})

app.get('/login/:email/:password', async (req,res) => {
    const email = req.params.email;
    const password = req.params.password;
    const session = driver.session();

    const result = await session.run(`match (u:User {email: '${email}'}) return u;`);
    session.close();
    if(result.records.length === 0){
        res.status(404).send({message: "Email not found"});
        return;
    }
    const props = result.records[0].get(0).properties;
    const userId = result.records[0].get(0).elementId;
    console.log(userId);

    bcrypt.compare(password, props.password, (err, result) =>{
        if(result === true){
            const token = jwt.sign({userId: userId}, 'secret-key');
            res.cookie('jwt',token);
            res.status(200).send({username: props.username, email: props.email});
        }else{
            res.status(401).send({message: "Wrong password"});
        }
    });
    

})


app.get("/getMovieDetails/:id", verifyToken, async (req,res) =>{
    const movieId = req.params.id;
    const userId = req.userId;

    var ratingRelationExists;
    var rating;

    const session = driver.session();
    const userExistsResult = await session.run(`return exists{match (u:User) where elementId(u)="${userId}"};`);
    
    const userExists = userExistsResult.records[0].get(0);
    if(!userExists){
        res.status(404).send({message: 'User not found'});
        return;
    }

    const movieResult = await session.run(`
    optional match (m:Movie) where elementId(m)="${movieId}" 
    optional match (m)-[:DIRECTED_BY]->(d:Director)
    optional match (m)-[:HAS_ACTOR]->(a:Actor) return m,d.name,collect(a.name);`);

    if(!movieResult.records[0].get(0) || !movieResult.records[0].get(1) || !movieResult.records[0].get(2)){
        res.status(404).send({message: 'Movie not found'});
        return;
    }

    const movie = {...movieResult.records[0].get(0).properties, id: movieResult.records[0].get(0).elementId, director: movieResult.records[0].get(1), actors: movieResult.records[0].get(2)};

    const relationTypeExistsResult = await session.run(`return exists{ ()-[r:RATED]->()};`);
    const relationTypeExists = relationTypeExistsResult.records[0].get(0);
    if(!relationTypeExists){
        ratingRelationExists = false;
    }else{
        const relatonResult = await session.run(`
        match (m:Movie) where elementId(m)='${movieId}' 
        match (u:User) where elementId(u)='${userId}' 
        optional match (u)-[r:RATED]->(m) return r;`);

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
    
    session.close();
})

app.get("/getMoviesBySearch/:search", verifyToken, async (req,res)=>{
    const search = req.params.search;

    const session = driver.session();
    const query = `match (m:Movie) where toLower(m.title) contains toLower('${search}') return m;`;

    const result = await session.run(query);
    session.close();

    var moviesList = [];
    result.records.forEach(record => {
        const movie = {
            id: record.get(0).elementId,
            title: record.get(0).properties.title,
            year: record.get(0).properties.year,
            genre: record.get(0).properties.genre,
            rating: record.get(0).properties.rating,
            imgSource: record.get(0).properties.imgSource
        }
        moviesList.push(movie);
    });

    res.status(200).send(moviesList);

})

app.get("/getMoviesWithActor/:actor", verifyToken, async (req,res)=>{

    const actor = req.params.actor;

    const session = driver.session();
    const result = await session.run(`match (a:Actor {name: '${actor}'}) match (m:Movie)-[:HAS_ACTOR]->(a) return m;`);

    if(result.records[0].get(0) == undefined){
        res.send(404).send({message: 'error: no movies found'});
    }

    var moviesList = [];
    result.records.forEach(record => {
        const movie = {
            id: record.get(0).elementId,
            title: record.get(0).properties.title,
            year: record.get(0).properties.year,
            genre: record.get(0).properties.genre,
            rating: record.get(0).properties.rating,
            imgSource: record.get(0).properties.imgSource
        }
        moviesList.push(movie);
    });

    res.status(200).send(moviesList);
})

app.get("/getMoviesByDirector/:director", verifyToken, async (req,res)=>{
    
    const director = req.params.director;

    const session = driver.session();
    const result = await session.run(`match (d:Director {name: '${director}'}) match (m:Movie)-[:DIRECTED_BY]->(d) return m;`);

    if(result.records[0].get(0) == undefined){
        res.send(404).send({message: 'error: no movies found'});
    }

    var moviesList = [];
    result.records.forEach(record => {
        const movie = {
            id: record.get(0).elementId,
            title: record.get(0).properties.title,
            year: record.get(0).properties.year,
            genre: record.get(0).properties.genre,
            rating: record.get(0).properties.rating,
            imgSource: record.get(0).properties.imgSource
        }
        moviesList.push(movie);
    });

    res.status(200).send(moviesList);
})

app.get("/getMovies", verifyToken, async (req,res)=>{
    const session = driver.session();
    const result = await session.run("match (m:Movie) return m;");

    if(result.records[0] && result.records[0].get(0) == undefined){
        res.send(404).send({message: 'error: no movies found'});
    }

    var moviesList = [];
    result.records.forEach(record => {
        const movie = {
            id: record.get(0).elementId,
            title: record.get(0).properties.title,
            year: record.get(0).properties.year,
            genre: record.get(0).properties.genre,
            rating: record.get(0).properties.rating,
            imgSource: record.get(0).properties.imgSource
        }
        moviesList.push(movie);
    });

    res.status(200).send(moviesList);
})


app.get("/getRecommendedMovies", verifyToken, async (req,res) => {
    
    const userId = req.userId;

    const session = driver.session();

    const enoughUsers = await session.run(`match (u:User) limit 2 return count(u) > 1 as userCount;`);
    if(!enoughUsers.records[0].get(0)) return;

    const similarUsersResult = await session.run(`match (u:User) where elementId(u)="${userId}" match (u)-[r1:RATED]->(m:Movie)<-[r2:RATED]-(otherUser:User) return otherUser.username, TOFLOAT(abs(r1.rating - r2.rating));`);
    if(similarUsersResult.length > 0 && similarUsersResult.records[0].get(0) == undefined){
        res.status(404).send({message: "No similar users found"});
        return;
    }

    const map = similarUsersResult.records
    .map((record)=> {return {username: record.get(0), ratingDiff: record.get(1)}})
    .reduce((mapping, record) => {
        if(mapping[record.username]){
            mapping[record.username] = { 
                ratingDiffSum: mapping[record.username].ratingDiffSum += record.ratingDiff, 
                relationsCount: mapping[record.username].relationsCount+1};
        }else{
            mapping[record.username] = { ratingDiffSum: record.ratingDiff, relationsCount: 1}
        }
        return mapping;
    },{});

    const scoreList = [];

    for(let k in map){
        scoreList.push({username: k, score: ((map[k].ratingDiffSum/map[k].relationsCount) + (0.2*map[k].relationsCount))});
    }

    scoreList.sort((a,b)=> a.score - b.score);

    let index = 0;
    var moviesList = [];
    do{
    
        const name = scoreList.at(index).username;

        const res = await session.run(`
        match (u:User) where elementId(u)='${userId}' 
        match (u2:User {username: '${name}'}) match (m:Movie) where not (u)-[:RATED]->(m) 
        match (u2)-[r:RATED]->(m) where r.rating > 6 return m;`);

        res.records.forEach(record => {
        
            const movie = {
                id: record.get(0).elementId,
                title: record.get(0).properties.title,
                year: record.get(0).properties.year,
                genre: record.get(0).properties.genre,
                rating: record.get(0).properties.rating,
                imgSource: record.get(0).properties.imgSource
            }
            moviesList.push(movie);
        });

        index++;
    }while(index < scoreList.length);

    res.status(200).send(moviesList);

})

app.put("/rateMovie/:movieId/:rating", verifyToken, async (req,res) => {
    const userId = req.userId;
    const movieId = req.params.movieId;
    const rating = req.params.rating;

    const session = driver.session();

    const userExistsResult = await session.run(`match (u:User) where elementId(u) = "${userId}" return u;`);
    if(userExistsResult.records[0].get(0) == undefined){
        res.status(404).send({message: 'User not found'});
    }
    const movieExistsResult = await session.run(`match (m:Movie) where elementId(m) = "${movieId}" return m;`);
    if(movieExistsResult.records[0].get(0) == undefined){
        res.status(404).send({message: 'Movie not found'});
    }

    const rateResult = await session.run(`
    match (u:User) where elementId(u) = "${userId}" 
    match (m:Movie) where elementId(m) = "${movieId}" 
    merge (u)-[r:RATED]->(m) set r.rating = ${rating}  return r;`);

    if(rateResult.records[0].get(0) == undefined){
        res.status(500).send({message: "Error while adding rating"});
        return;
    }

    res.status(200).send({message: "Rating added"});
    
})

app.post("/addMovie", verifyToken, async (req,res)=>{
    console.log(req.body);

    var title, year, genre, rating, imgSource, description, director, actors;
    var actorsList;

    const requiredFields: (keyof Movie)[] = [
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
        req.body[key] !== undefined &&
        req.body[key] !== null &&
        req.body[key] !== ''
    );

    if(isValid){
            actors = req.body.actors.replaceAll("'","\"");
            actors[0] = "'";
            actors[actors.length] = "'";

            actorsList = JSON.parse(actors);

            title = req.body.title;
            year = req.body.year;
            genre = req.body.genre;
            rating = req.body.rating;
            imgSource = req.body.imgSource;
            description = req.body.description;
            director = req.body.director;

        }
    
        const session = driver.session();
    const matchResult = await session.run(`match (m:Movie {title: '${title}'}) return m;`);
    if(matchResult.records.length !== 0){
        res.status(409).send({message: "Movie with that title already exists"});
        return;
    }

    let query = `merge (m:Movie {title: "${title}", year: "${year}", genre: "${genre}", rating: "${rating}", imgSource: "${imgSource}", description: "${description}"}) 
                 merge (d:Director {name: "${director}"}) 
                 merge (d)-[:DIRECTED]->(m)-[:DIRECTED_BY]->(d)`;
    
    actorsList.forEach((a, index) => {
        query += ` merge (a${index}:Actor {name: "${a}"}) 
                  merge (a${index})-[:ACTED_IN]->(m)-[:HAS_ACTOR]->(a${index})`
    })
    query += "return m;";
    
    const addResult = await session.run(query);
    session.close();
    if(addResult.records.length !== 0){
        const resTitle = addResult.records[0].get(0).properties.title;
        res.status(200).send({message: `Movie ${resTitle} added`});
        return;
    }

    res.status(400).send({message:'error while adding movie'});
})


function verifyToken(req, res, next) {

    const token = req.cookies['jwt'];
    if (!token) return res.status(401).send({ error: 'Access denied' });
    try {
        const decoded = jwt.verify(token, 'secret-key');
        req.userId = decoded.userId;
        next();
    }catch (error) {
        res.status(401).send({ error: 'Invalid token' });
    }
};

app.listen(process.env.LISTENING_PORT, '0.0.0.0',() => {
    console.log("Listening on " + process.env.LISTENING_PORT);
})