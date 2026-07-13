import { io } from "socket.io-client";
import { SOCKET_URL } from "../config";

const token = localStorage.getItem("token"); // Or wherever you store it

export const socket = io(SOCKET_URL, {
  auth: {
    token: token, // This must be passed for io.use in server.js to pass
  },
  autoConnect: false, // Recommended: control connection manually
});