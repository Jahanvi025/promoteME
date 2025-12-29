import axios, { Axios } from "axios";
import createHttpError from "http-errors";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();
const MARKET_PLACE_API_URL = process.env.MARKET_PLACE_API_URL || "http://localhost:3001";
const JWT_SECRET = process.env.JWT_SECRET || "TOP_SECRET";
const USER_API_URL = process.env.USER_API_URL || "http://localhost:3000";

type SocialAuth = {
  email: string;
  firstName: string;
  lastName: string;
  profile_picture: string;
  id: string;
  displayName: string;
  provider: "google" | "facebook" | "linkedin";
  isCreator?: boolean;
  isFan?: boolean;
  lastActiveRole?: string;
};

type LoginAuth = {
  email: string;
  firstName: string;
  lastName: string;
  profile_picture: string;
  username: string;
  displayName: string;
  id: string;
  provider: "manual";
  lastActiveRole: string;
  isCreator: boolean;
  isFan: boolean;
  accessToken: string;
  "proxy-access-token": string;
  stripeAccountId: string;
};

type LoginPayload = {
  email: string;
  password: string;
};

type SocialLogin = {
  email: string;
  firstName: string;
  lastName: string;
  profile_picture: string;
  displayName: string;
  username: string;
  id: string | number;
  accessToken: string;
  isCreator: boolean;
  lastActiveRole: string;
  isFan: boolean;
  "proxy-access-token": string;
  provider: "google" | "facebook" | "linkedin";
  stripeAccountId: string;
};

export const googleDataByToken = async (
  access_token: string
): Promise<SocialAuth> => {
  try {

    if (!access_token) {
      throw createHttpError(400, { message: "Access token is required!" });
    }

    const { data } = await axios.get<{
      email: string;
      picture: string;
      name: string;
      given_name: string;
      family_name: string;
    }>("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: "Bearer " + access_token },
    });

    const { email, picture } = data;
    const firstName = data.given_name;
    const lastName = data.family_name;
    const displayName = data.name;
    return {
      email,
      firstName,
      lastName,
      displayName,
      profile_picture: picture,
      id: "",
      provider: "google",
    }
  } catch (error: any) {
    throw createHttpError(401, { message: "User is not authenticated to login through Google" })
  };
};

export const facebookDataByToken = async (
  access_token: string
): Promise<SocialAuth> => {
  try {
    // const urlSearchParams = new URLSearchParams({
    //   fields:
    //     "id,email,first_name,last_name,link,name,gender,birthday,education,cover,devices,interested_in,languages,political,games','picture.type(large),friends,ids_for_business",
    //   access_token: access_token,
    // });
    let fields = ['id', 'email', 'first_name', 'last_name', 'link', 'name', 'gender', 'birthday', 'education', 'cover', 'devices', 'interested_in', 'languages', 'political', 'games', 'picture.type(large)', 'friends', 'ids_for_business'];
    var graphApiUrl = 'https://graph.facebook.com/v19.0/me?fields=' + fields.join(',');
    if (!access_token) {
      throw createHttpError(400, { message: "Facebook token is required!" });
    }
    const { data } = await axios.get<{
      id: string;
      name: string;
      email: string;
      picture: {
        data: {
          url: string;
        };
      };
    }>(graphApiUrl, {
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${access_token}`,
      }
    });

    const [firstName = "", lastName = ""] = data?.name.split(" ") || ["", ""];
    return {
      email: data.email,
      firstName,
      lastName,
      id: data.id,
      displayName: data?.name,
      profile_picture: data?.picture?.data?.url,
      provider: "facebook",
    };
  } catch (error: any) {
    throw createHttpError(401, { message: "User is not authenticated to login through Facebook" })
  };
};

export const linkedinDataByToken = async (
  access_token: string
): Promise<SocialAuth> => {
  try {
    const urlSearchParams = new URLSearchParams({
      oauth2_access_token: access_token,
    });
    if (!access_token) {
      throw createHttpError(400, { message: "Linkedin token is required!" });
    }
    const { data } = await axios.get<{
      sub: string;
      given_name: string;
      family_name: string;
      email: string;
      picture: string;
      name: string;
    }>(`https://api.linkedin.com/v2/userinfo?${urlSearchParams.toString()}`);

    return {
      email: data.email,
      firstName: data.given_name,
      lastName: data.family_name,
      displayName: data?.name,
      id: data.sub,
      profile_picture: data.picture,
      provider: "linkedin",
    };
  } catch (error: any) {
    throw createHttpError(401, { message: "User is not authenticated to login through LinkedIn" })
  };
};

export const loginDataManual = async (
  payload: LoginPayload
): Promise<LoginAuth> => {
  try {
    const proxy_token = createProxyToken("/marketplace")
    const marketplace = axios.create({
      baseURL: `${MARKET_PLACE_API_URL}/api`,
      headers: {
        "proxy-access-token": proxy_token
      }
    });
    console.log(payload);
    const { data } = await marketplace.post<{
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      image: string;
      accessToken: string;
      username: string;
      displayName: string;
      lastActiveRole: string;
      isCreator: boolean;
      isFan: boolean;
      stripeAccountId: string
    }>(`/users/info`, payload);

    console.log(data, 'this is user data from user info endpoint');
    if (!data?.id) {
      throw createHttpError(401, { message: "Market place with provided detail not authenticated!" });
    }

    return {
      email: data?.email,
      firstName: data?.firstName,
      lastName: data?.lastName,
      id: data?.id,
      profile_picture: data?.image,
      username: data?.username,
      displayName: data?.displayName,
      lastActiveRole: data?.lastActiveRole,
      isCreator: data?.isCreator,
      isFan: data?.isFan,
      accessToken: data?.accessToken,
      "proxy-access-token": proxy_token,
      provider: "manual",
      stripeAccountId: data?.stripeAccountId || "",
    };
  } catch (error) {
    throw createHttpError(400, { message: "User with provided credentials is not authenticated!" });
  }
};

export const createProxyToken = (route: string) => {
  const jwtSecret = JWT_SECRET;
  const issued_for = route.startsWith("/users") ? "users" : route.startsWith("/marketplace") ? "marketplace" : "";
  const token = jwt.sign({ "issued_by": "gateway", "issued_at": new Date().getTime(), issued_for }, jwtSecret);
  return token;
};

export const userLogin = async (
  payload: SocialAuth
): Promise<any> => {
  const proxy_token = createProxyToken("/users");
  const user = axios.create({
    baseURL: `${USER_API_URL}/api`,
    headers: {
      "proxy-access-token": proxy_token
    }
  });
  const { data } = await user.post<{
    id: string | number;
    firstName: string;
    lastName: string;
    email: string;
    image: string;
    accessToken: string;
  }>(`/users/login`, payload);

  if (!data?.id) {
    throw createHttpError(401, { message: "User with provided detail not authenticated!" });
  }

  return data;
};

export const marketPlaceLogin = async (
  payload: SocialAuth
): Promise<SocialLogin | null> => {
  try {
    const proxy_token = createProxyToken("/marketplace");
    const marketplace = axios.create({
      baseURL: `${MARKET_PLACE_API_URL}/api`,
      headers: {
        "proxy-access-token": proxy_token
      }
    });
    const { email, provider, id: providerId, firstName, lastName, displayName, profile_picture } = payload;
    const { data } = await marketplace.post<{
      id: string;
      firstName: string;
      lastName: string;
      displayName: string;
      email: string;
      profile_picture: string;
      isCreator: boolean;
      accessToken: string;
      username: string;
      lastActiveRole: string;
      isFan: boolean;
      stripeAccountId: string;
    }>(`/users/social-login`, { email, provider, providerId, firstName, lastName, displayName, profile_picture });

    if (!data.id) {
      throw createHttpError(401, { message: "Marketplace with provided detail not authenticated!" });
    }

    return {
      id: data?.id, email: data?.email, firstName: data?.firstName,
      provider: payload?.provider, lastName: data?.lastName, accessToken: data?.accessToken, "proxy-access-token": proxy_token, profile_picture: data?.profile_picture, displayName: data?.displayName, username: data?.username, stripeAccountId: data?.stripeAccountId, isCreator: data?.isCreator, isFan: data?.isFan, lastActiveRole: data?.lastActiveRole
    }
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      throw createHttpError(400, { message: error.response.data })
    }
    throw createHttpError(400, { message: "Error occurred while fetching user data" })
  };
}
