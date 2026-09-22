import { createPagesFunctionHandler } from "@remix-run/cloudflare-pages";

// Vite copies `public/functions/` to `build/client/functions/`
// The `cp -r build/server build/client/server` step (in package.json build script)
// copies the Remix server bundle to `build/client/server/`
// So `../server` resolves to `build/client/server/index.js`
import * as build from "../server";

export const onRequest = createPagesFunctionHandler({ build });
