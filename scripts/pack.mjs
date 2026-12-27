// Static hosts need not negotiate content encoding. Keep the original JSON downloads.
import { gzipSync } from "node:zlib";
import { readFileSync, writeFileSync, copyFileSync } from "node:fs";
for (const id of ["final", "validation", "development", "replications"]) {
  const file = "dist/" + id + ".json";
  writeFileSync(file + ".gz", gzipSync(readFileSync(file), { level: 9 }));
}

copyFileSync("docs/demo.mp4", "dist/demo.mp4");
copyFileSync("docs/walkthrough.mp4", "dist/walkthrough.mp4");
