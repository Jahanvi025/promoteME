import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { createProxyMiddleware } from "http-proxy-middleware";
import { services, userSocketService, marketPlaceSocketService } from "./services";
import dotenv from "dotenv";
import authRoutes from "./routes/auth";
import bodyParser = require("body-parser");
import errorHandler from "./middleware/error";
import marketRoutes from "./routes/market.auth";
import {
  createProxyToken
} from "./services/auth";

dotenv.config();

const port = process.env.PORT || 3000;

// Create an instance of Express app
const app = express();

// Middleware setup
app.use(cors()); // Enable CORS
app.use(helmet()); // Add security headers
app.use(morgan("combined")); // Log HTTP requests
app.disable("x-powered-by"); // Hide Express server information
// app.use(bodyParser.urlencoded({ extended: false }));
// app.use(bodyParser.json());
// app.use(express.json());

//Set up proxy middleware for each microservice
services.forEach(({ route, target, filter }) => {
  // Proxy options
  const proxyOptions = {
    target,
    changeOrigin: true,
    pathFilter: filter,
    pathRewrite: {
      [`^${route}`]: "",
    },
    headers: {
      'proxy-access-token': createProxyToken(route)
    },
    logger: console
  };

  app.use(route, createProxyMiddleware(proxyOptions));
});

//Set up proxy middleware for each microservice socket


const userProxyOptions = {
  target: userSocketService.target,
  changeOrigin: true,
  logger: console,
  pathFilter: userSocketService.socketfilter,
  ws: true,
};


const marketPlaceProxyOptions = {
  target: marketPlaceSocketService.target,
  changeOrigin: true,
  logger: console,
  pathFilter: marketPlaceSocketService.socketfilter,
  ws: true,
};

const userSocketProxy = createProxyMiddleware(userProxyOptions)
const marketPlaceSocketProxy = createProxyMiddleware(marketPlaceProxyOptions)

app.use(userSocketService.route, userSocketProxy);
app.use(marketPlaceSocketService.route, marketPlaceSocketProxy);

app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());
app.use(express.json());

app.use("/users/auth", authRoutes);
app.use("/marketplace/auth", marketRoutes);

app.use(errorHandler);
const server = app.listen(port, () => {
  console.log("App running on port", port);
});

server.on('upgrade', function(req:any, socket:any, head) {
  if (req.url.indexOf(userSocketService.route) === 0) {
    userSocketProxy.upgrade(req, socket, head);
  }
});
server.on('upgrade', function(req:any, socket:any, head) {
  if (req.url.indexOf(marketPlaceSocketService.route) === 0) {
      marketPlaceSocketProxy.upgrade(req, socket, head);
  }
});
