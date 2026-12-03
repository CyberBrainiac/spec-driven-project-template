import { installGlobalErrorListeners } from "@/lib/errors";

// Next.js runs this file in the browser before React starts, so the listeners
// also catch the first errors of the page (openspec change 261203-1041, ER7).
installGlobalErrorListeners();
