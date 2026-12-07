FROM node:20-alpine

WORKDIR /App

COPY package*.json ./

RUN npm install

COPY . .

EXPOSE 3000 5000
