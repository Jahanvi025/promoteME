import express from "express";
import { catchError, validate } from "../services/validator";
import expressAsyncHandler from "express-async-handler";
import {
  facebookDataByToken,
  googleDataByToken,
  linkedinDataByToken,
  loginDataManual,
  marketPlaceLogin
} from "../services/auth";
import { createResponse } from "../helper/response";
const router = express.Router();

router.post(
  "/google",
  validate("token"),
  catchError,
  expressAsyncHandler(async (req, res) => {
    const { access_token } = req.body;
    const data = await googleDataByToken(access_token);
    const marketplaceData = await marketPlaceLogin(data);
    res.send(createResponse(marketplaceData));
  })
);

router.post(
  "/facebook",
  validate("token"),
  catchError,
  expressAsyncHandler(async (req, res) => {
    const { access_token } = req.body;
    // const params = {
    //   code: access_token,
    //   client_id: req.body.clientId,
    //   client_secret: process.env.LINKEDIN_CLIENT_SECRET,
    //   redirect_uri: "http://localhost:8080/",
    //   grant_type: 'authorization_code',
    // };
    // const accessTokenUrl = 'https://www.linkedin.com/oauth/v2/accessToken';
    // const response = await axios.post(accessTokenUrl, params, {
    //   headers: {
    //     'Content-Type': 'application/x-www-form-urlencoded'
    //   }
    // });
    // if (response?.status !== 200) {
    //   throw createHttpError(400, { message: response.data?.error_description });
    // }
    const data = await facebookDataByToken(access_token);
    const marketplaceData = await marketPlaceLogin(data);
    res.send(createResponse(marketplaceData));
  })
);

router.post(
  "/linkedin",
  validate("token"),
  catchError,
  expressAsyncHandler(async (req, res) => {
    const { access_token } = req.body;
    const data = await linkedinDataByToken(access_token);
    const marketplaceData = await marketPlaceLogin(data);
    res.send(createResponse(marketplaceData));
  })
);

router.post(
  "/login",
  validate("login"),
  catchError,
  expressAsyncHandler(async (req, res) => {
    const data = await loginDataManual(req.body);
    console.log(data)
    res.send(createResponse(data));
  })
);

export default router;
