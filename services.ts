// Define routes and corresponding microservices
const filter = (pathname: string) => {
  console.log({ pathname });
  return !pathname.includes("/auth") && !pathname.includes("socket")
};
export const services = [
  {
    route: "/users",
    // target: "https://valuegivr.com/api/",
    target: "http://localhost:4000/api/",
    filter,
  },
  {
    route: "/marketplace",
    // target: "https://marketplace.valuegivr.com/api/",
    target: "http://localhost:3001/api/",
    filter,
  },
];

const socketfilter = (pathname: string) => {
  return pathname.includes("socket");
};
export const userSocketService = {
  route: "/user-socket",
  target: "https://valuegivr.com",
  socketfilter,
}

export const marketPlaceSocketService = {
  route: "/marketplace-socket",
  // target: "https://marketplace.valuegivr.com",
  target: "http://localhost:3001",
  socketfilter,
}
