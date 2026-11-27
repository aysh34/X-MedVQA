import { createApp } from "./app.js";
import { env } from "./config/env.js";

const server = createApp().listen(env.PORT, () => {
  console.log(`Server listening on port ${env.PORT}`);
});

function shutdown() {
  server.close((error) => {
    if (error) {
      console.error("Error while shutting down the server", error);
      process.exitCode = 1;
    }
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
