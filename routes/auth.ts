import express from "express";
import { catchError, validate } from "../services/validator";
import expressAsyncHandler from "express-async-handler";
import {
  facebookDataByToken,
  googleDataByToken,
  linkedinDataByToken,
  userLogin
} from "../services/auth";
import axios from "axios";
import createHttpError from "http-errors";
const router = express.Router();

router.post(
  "/google",
  validate("token"),
  catchError,
  expressAsyncHandler(async (req, res) => {
    const { access_token } = req.body;
    const data = await googleDataByToken(access_token);
    const userData = await userLogin(data);
    res.send(userData);
  })
);

router.post(
  "/facebook",
  validate("code"),
  expressAsyncHandler(async (req, res) => {
    const { code } = req.body;
    const params = {
      code: code,
      client_id: req.body.clientId,
      client_secret: process.env.FACEBOOK_CLIENT_SECRET,
      redirect_uri: "http://localhost:8080/",
      grant_type: 'authorization_code',
    };

    const accessTokenUrl = 'https://graph.facebook.com/v19.0/oauth/access_token';
    const response = await axios.post(accessTokenUrl, params, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });

    console.log("chekc for respionse", response)
    if (response?.status !== 200) {
      throw createHttpError(400, { message: response.data?.error_description });
    }
    const data = await facebookDataByToken(response.data?.access_token);
    const userData = await userLogin(data);
    res.send({ data: [userData], message: "success", status: 105 });
  })
);

router.post(
  "/linkedin",
  validate("code"),
  expressAsyncHandler(async (req, res) => {
    console.log("in router linkedin")
    const { code } = req.body;
    const params = {
      code: code,
      client_id: req.body.clientId,
      client_secret: process.env.LINKEDIN_CLIENT_SECRET,
      redirect_uri: "http://localhost:8080/",
      grant_type: 'authorization_code',
    };
    const accessTokenUrl = 'https://www.linkedin.com/oauth/v2/accessToken';
    const response = await axios.post(accessTokenUrl, params, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });
    if (response?.status !== 200) {
      throw createHttpError(400, { message: response.data?.error_description });
    }

    const data = await linkedinDataByToken(response.data?.access_token);

    const userData = await userLogin(data);
    res.send({ data: [userData], message: "success", status: 105 });
  })
);

export default router;
