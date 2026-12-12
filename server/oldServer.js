// // //const readFile = require("fs/promises");
// // const express = require('express');
// // const neo4j = require('neo4j-driver');
// // const bcrypt = require('bcrypt');
// // const cors = require('cors');
// // const jwt = require('jsonwebtoken');
// // const cookie = require('cookie');
// // const cookieParser = require('cookie-parser');
// // const bodyParser = require('body-parser');
// // const request = require('request');
// import express from 'express';
// import neo4j from 'neo4j-driver';
// import bcrypt from 'bcrypt';
// import cors from 'cors';
// import jwt from 'jsonwebtoken';
// import cookieParser from 'cookie-parser';
// import bodyParser from 'body-parser';
// import { readFile } from 'fs/promises';


// const app = express();

// app.use(cors({
//     origin: 'http://localhost:3000',
//     credentials: true
// }));
// app.use(cookieParser());
// app.use(bodyParser.urlencoded({
//     extended: true
// }));
// app.use(bodyParser.json());

// const driver = neo4j.driver(
//     process.env.NEO4J_URI, 
//     neo4j.auth.basic(
//         process.env.NEO4J_USER, 
//         process.env.NEO4J_PASSWORD
//     )
// );

// async function seedData(session){
//     try{
//         const filePath = new URL("./databaseInitData.json", import.meta.url);
//         const rawData = await readFile(filePath, 'utf-8');
//         const parseData = JSON.parse(rawData);
//         console.log("parsed movies data count: ", parseData.length);



//         const res = await addMovies(parseData);
//         for(let m of res.results){
//             //m.movieId
//         }
//     }catch(err){
//         console.log(err);
//         throw err;
//     }
// }

// async function initDatabase(){
//     const session = driver.session();
    
//     try{
//         await session.run(`
//             CREATE CONSTRAINT user_email_unique IF NOT EXISTS
//             FOR (u:User)
//             REQUIRE u.email IS UNIQUE
//         `);

//         await session.run(`
//             CREATE CONSTRAINT movie_title_unique IF NOT EXISTS
//             FOR (m:Movie)
//             REQUIRE m.title IS UNIQUE
//         `);

//         await session.run(`
//             CREATE CONSTRAINT actor_name_unique IF NOT EXISTS
//             FOR (a:Actor)
//             REQUIRE a.name IS UNIQUE
//         `);

//         seedData(session);

//         console.log('Database constraints initialized.');
//     }catch(error){
//         console.log("Failed to initialize database: ", error);
//         throw error;
//     }finally{
//         await session.close();
//     }

// }

// app.post('/register', async (req, res) =>{
//     const {username, email, password} = req.body

//     console.log(username, email, password);

//     if(!username || !email || !password)
//         return res.status(404).send({message: "Missing required fields"});

//     const session = driver.session();
    
//     try {

//         const passwordHash = await bcrypt.hash(password, 10);

//         const createResult = await session.run(
//             `merge (u:User { email: $email }) 
//             set u.username=$username, 
//                 u.password=$passwordHash
//             return u;`, {username, email, passwordHash});

//         if(createResult.records.length > 0)
//             res.status(201).send({message: "User registred"});
//         else
//             res.status(409).send({message: "User already exists"});
//     }
//     catch (error) {
//         console.error(error);
//         res.status(500).send({ message: 'Internal server error' });
//     }
//     finally {
//         await session.close();
//     }
// })


// app.post('/login', async (req,res) => {
//     const {email, password} = req.body

//     console.log("data: ", email, password, req.body, process.env.JWT_SECRET_KEY)

//     const session = driver.session();

//     try {
//         const result = await session.run(`match (u:User {email: $email}) return u;`, {email});

//         if(result.records.length === 0){
//             return res.status(404).send({message: "Email not found"});
//         }
//         const props = result.records[0].get(0).properties;
//         const userId = result.records[0].get(0).elementId;

//         bcrypt.compare(password, props.password, (err, result) =>{
//             if(result === true){
//                 const token = jwt.sign({userId: userId}, process.env.JWT_SECRET_KEY);
//                 res.cookie('jwt',token, {
//                     httpOnly: true,
//                     maxAge: 60*60*1000,
//                     sameSite: 'lax'
//                 });
//                 res.status(200).send({username: props.username, email: props.email});
//             }else{
//                 res.status(401).send({message: "Wrong password"});
//             }
//         });
//     }
//     catch (error) {
//         console.error(error);
//         res.status(500).send({ message: 'Internal server error' });
//     }
//     finally {
//         await session.close();
//     }
// })


// app.get("/getMovieDetails/:id", verifyToken, async (req,res) =>{
//     const movieId = req.params.id;
//     const userId = req.userId;
//     console.log("data: ", userId, movieId)
//     var ratingRelationExists;
//     var rating;

//     const session = driver.session();


//     try {
//         const userExistsResult = await session.run(`return exists{match (u:User) where elementId(u)=$userId};`, {userId});
    
//         const userExists = userExistsResult.records[0].get(0);
//         if(!userExists){
//             res.status(404).send({message: 'User not found'});
//             return;
//         }

//         const movieResult = await session.run(`
//         optional match (m:Movie) where elementId(m)=$movieId
//         optional match (m)-[:DIRECTED_BY]->(d:Director)
//         optional match (m)-[:HAS_ACTOR]->(a:Actor) 
//         return m,d.name,collect(a.name);`, 
//         {movieId});

//         if(!movieResult.records[0].get(0) || !movieResult.records[0].get(1) || !movieResult.records[0].get(2)){
//             res.status(404).send({message: 'Movie not found'});
//             return;
//         }

//         const movie = {
//             ...movieResult.records[0].get(0).properties, 
//             id: movieResult.records[0].get(0).elementId, 
//             director: movieResult.records[0].get(1), 
//             actors: movieResult.records[0].get(2)
//         };

//         const relationTypeExistsResult = await session.run(`return exists{ ()-[r:RATED]->()};`);
//         const relationTypeExists = relationTypeExistsResult.records[0].get(0);

//         if(!relationTypeExists){
//             ratingRelationExists = false;
//         }else{
//             const relatonResult = await session.run(`
//             match (m:Movie) where elementId(m)=$movieId
//             match (u:User) where elementId(u)=$userId
//             optional match (u)-[r:RATED]->(m) 
//             return r;`,
//             {movieId, userId});

//             const relation = relatonResult.records[0].get(0);
//             if(!relation){
//                 ratingRelationExists = false;
//                 rating = 0;
//             }else{
//                 ratingRelationExists = true;
//                 rating = relation.properties.rating;
//             }
            
//         }
//         res.status(200).send({movie: movie, userRated: ratingRelationExists, userRating: rating});
        
//     }
//     catch (error) {
//         console.error(error);
//         res.status(500).send({ message: 'Internal server error' });
//     }
//     finally {
//         await session.close();
//     }
// })

// app.get("/getMoviesBySearch/:search", verifyToken, async (req,res)=>{
//     const search = req.params.search;

//     const session = driver.session();

//     try {
//         const result = await session.run(`match (m:Movie) where toLower(m.title) contains toLower($search) return m;`, {search});

//         const moviesList = result.records.map(mapRecords);

//         res.status(200).send(moviesList);
//     }
//     catch (error) {
//         console.error(error);
//         res.status(500).send({ message: 'Internal server error' });
//     }
//     finally {
//         await session.close();
//     }
// })

// function mapRecords(record){
//     const rec = record.get('m');
//     return {
//         id: rec.elementId,
//         ...rec.properties
//     }
// }

// app.get("/getMoviesWithActor/:actor", verifyToken, async (req,res)=>{

//     const actor = req.params.actor;
//     const session = driver.session();


//     try {
//         const result = await session.run(`match (a:Actor {name: $actor}) match (m:Movie)-[:HAS_ACTOR]->(a) return m;`, {actor});

//         if(result.records[0].get(0) == undefined){
//             res.send(404).send({message: 'error: no movies found'});
//         }

//         const moviesList = result.records.map(mapRecords);

//         res.status(200).send(moviesList);
//     }
//     catch (error) {
//         console.error(error);
//         res.status(500).send({ message: 'Internal server error' });
//     }
//     finally {
//         await session.close();
//     }


    
// })

// app.get("/getMoviesByDirector/:director", verifyToken, async (req,res)=>{
    
//     const director = req.params.director;

//     const session = driver.session();

//     try {
//         const result = await session.run(`match (d:Director {name: $director}) match (m:Movie)-[:DIRECTED_BY]->(d) return m;`, {director});
    
//         if(result.records[0].get(0) == undefined){
//             res.send(404).send({message: 'error: no movies found'});
//         }
    
//         const moviesList = result.records.map(mapRecords);
    
//         res.status(200).send(moviesList);
//     }
//     catch (error) {
//         console.error(error);
//         res.status(500).send({ message: 'Internal server error' });
//     }
//     finally {
//         await session.close();
//     }
    
// })

// app.get("/getMovies", verifyToken, async (req,res)=>{
//     const session = driver.session();

//     try {
//         const result = await session.run("match (m:Movie) limit 25 return m;");
    
//         if(result.records[0] && result.records[0].get(0) == undefined){
//             res.send(404).send({message: 'error: no movies found'});
//         }
    
//         const moviesList = result.records.map(mapRecords);
    
//         res.status(200).send(moviesList);
//     }
//     catch (error) {
//         console.error(error);
//         res.status(500).send({ message: 'Internal server error' });
//     }
//     finally {
//         await session.close();
//     }
// })


// app.get("/getRecommendedMovies", verifyToken, async (req,res) => {
    
//     const userId = req.userId;
//     const session = driver.session();

//     try {
//         const recommendationsQuery = `
//             match (u:User) limit 2 with count(u) as userCount where userCount > 1 
//             match (u:User) where elementId(u)=$userId 
//             match (u)-[r1:RATED]->(m:Movie)<-[r2:RATED]-(otherUser:User) 
//             with otherUser as other, u as user, SUM(TOFLOAT(abs(r1.rating - r2.rating))) as RatingDiffSum, count(*) as CommonRatingsCount
//             with other, user, RatingDiffSum/CommonRatingsCount + 0.2*CommonRatingsCount as Score
//             order by Score desc
//             match (other)-[r:RATED]->(m:Movie) 
//             where r.rating > 6 and not (user)-[:RATED]->(m)
//             return m;
//         `
//         const queryResult = await session.run(recommendationsQuery, {userId});
        
//         let moviesList = [];
//         queryResult.records.forEach(record => {
//             let data = record.get(0);
//             const movie = {
//                 id: data.elementId,
//                 ...data.properties
//             }
//             moviesList.push(movie);
//         });

//         res.status(200).send(moviesList);
//     }
//     catch (error) {
//         console.error(error);
//         res.status(500).send({ message: 'Internal server error' });
//     }
//     finally {
//         await session.close();
//     }
// })

// app.put("/rateMovie", verifyToken, async (req,res) => {
//     const userId = req.userId;
//     const {movieId, rating} = req.body
//     console.log("rating movie: ", movieId, rating)

//     if(!movieId || !rating)
//         res.status(400).send({message: 'invalid parameters'});

//     const session = driver.session();

//     try {    
//         const rateResult = await session.run(`
//         match (u:User) where elementId(u) = $userId
//         match (m:Movie) where elementId(m) = $movieId
//         merge (u)-[r:RATED]->(m) set r.rating = $rating 
//         return r;`,
//         {userId, movieId, rating});
        
//         if(!rateResult.records[0] || (rateResult.records[0] && rateResult.records[0].get(0) == undefined))
//             return res.status(500).send({message: "Error while adding rating"});
    
//         res.status(200).send({message: "Rating added"});
//     }
//     catch (error) {
//         console.error(error);
//         res.status(500).send({ message: 'Internal server error' });
//     }
//     finally {
//         await session.close();
//     }
// })

// async function addMovies(movies){

//     const moviesList = Array.isArray(movies)? movies : [movies];
//     const session = driver.session();
//     const results = []

//     try{
//         for(const movie of moviesList){
//             results.push(await addMovie(session, movie));
//         }
        
//         const addedCount = results.filter((r) => r.success).length
//         return {
//             status: addedCount === moviesList.length? 200 :
//                 addedCount === 0? 400 : 207,
//             results
//         }
//     }finally{
//         await session.close();
//     }
// }

// async function addMovie(session, data, writeMovieId){

//     const isValid = isValidMovieData(data)
//     if(!isValid){
//         return {
//             title: data.title,
//             success: false, 
//             message: "invalid data",
//         };
//     }
    
//     const query = 
//         `merge (m:Movie { title: $title, year: $year, genre: $genre })
//         set m.rating=$rating,
//             m.imgSource=$imgSource,
//             m.description=$description
//         merge (d:Director {name: $director}) 
//         merge (d)-[:DIRECTED]->(m)
//         merge (m)-[:DIRECTED_BY]->(d)
//         with m unwind $actors as actorName
//             merge (a:Actor {name: actorName})
//             merge (m)-[:HAS_ACTOR]->(a)
//             merge (a)-[:ACTED_IN]->(m)
//         return distinct m;`;

//     try{

//         const addResult = await session.run(query, data);
//         if(addResult.records.length !== 0){
//             return {
//                 title: data.title,
//                 success: true,
//                 message: `Movie ${data.title} added`,
//                 movieId: writeMovieId? addResult.records[0].get('m').elementId : undefined
//             };
//         }

//         return {
//             title: data.title,
//             success: false, 
//             message: 'Error while adding movie'
//         };

//     }catch(error){
//         console.error(error);
//         return {
//             title: data.title,
//             success: false, 
//             message: 'Internal server error'
//         };
//     }
// }

// function isValidMovieData(data){

//     if(data === null || typeof data !== 'object' || Array.isArray(data))
//         return false;

//     const requiredFields = [
//             'title',
//             'year',
//             'genre',
//             'rating',
//             'imgSource',
//             'description',
//             'director',
//             'actors'
//         ];

//     const isValid = requiredFields.every(key =>
//         data[key] !== undefined &&
//         data[key] !== null &&
//         data[key] !== ''
//     );

//     if(!Array.isArray(data.actors)) 
//         return false;

//     if(data.actors.length === 0) 
//         return false;

//     return isValid;
// }

// app.post("/addMovies", verifyToken, async (req,res)=>{
//         console.log(req.body);
//         const result = await addMovies(req.body);
//         return res.status(result.status).send(result.results);
// })

// async function startServer(){
//     try{
//         const serverInfo = await driver.getServerInfo();
//         console.log("server info: ", serverInfo);

//         await initDatabase();

//         app.listen(process.env.LISTENING_PORT, '0.0.0.0',() => {
//             console.log("Listening on " + process.env.LISTENING_PORT);
//         })
//     }catch(error){
//         console.error('Server startup failed:', error);
//         process.exit(1);
//     }
// }


// function verifyToken(req, res, next) {

//     const token = req.cookies['jwt'];
//     if (!token) return res.status(401).send({ error: 'Access denied' });
//     try {
//         const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
//         req.userId = decoded.userId;
//         next();
//     }catch (error) {
//         res.status(401).send({ error: 'Invalid token' });
//     }
// };

// process.on('SIGTERM', async () => {
//     await driver.close();
//     process.exit(0);
// });


// startServer();
