
const http = require("http");
const WebSocket = require("ws");
const Y = require("yjs");
const { setupWSConnection } = require("y-websocket/bin/utils.js");

const server = http.createServer();

const wss = new WebSocket.Server({ server });

wss.on("connection", (connection, request) => {
  const docName = decodeURIComponent(
    request.url.slice(1).split("?")[0]
  );

  console.log("User connected:", docName);

  setupWSConnection(connection, request, {
    docName,
  });
});

server.listen(1234, () => {
  console.log("Mirro Yjs server running on port 1234");
});
