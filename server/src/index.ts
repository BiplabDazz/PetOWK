import { CONFIG } from "./config";
import { createApp } from "./app";

const app = createApp();

app.listen(CONFIG.PORT, () => {
  console.log(`[api] PetOWK API running on :${CONFIG.PORT}`);
});
