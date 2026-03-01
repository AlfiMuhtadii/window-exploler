import { createApp } from "@/interface/http/app";
import { CachedFolderRepository } from "@/infrastructure/repositories/CachedFolderRepository";
import { PostgresFolderRepository } from "@/infrastructure/repositories/PostgresFolderRepository";

const port = Number(process.env.PORT || 3000);
const repository = new CachedFolderRepository(new PostgresFolderRepository(), 5_000);
const app = createApp({ folderRepository: repository });

app.listen(port);

console.log(`API listening on http://localhost:${port}/api/v1`);
