import { cp, mkdir } from "node:fs/promises";
import { join } from "node:path";

const standalone = join(".next", "standalone");

await mkdir(join(standalone, ".next"), { recursive: true });
await cp("public", join(standalone, "public"), { recursive: true });
await cp(join(".next", "static"), join(standalone, ".next", "static"), { recursive: true });
