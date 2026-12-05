import { resolve } from "node:path";
import { generateApi } from "swagger-typescript-api";

await generateApi({
  name: "Api.ts",
  output: resolve("src/api"),
  input: resolve(process.argv[2] ?? "src/api/swagger.json"),
  httpClientType: "axios",
  moduleNameIndex: 1,
});
