import { app } from "electron";
import semver from "semver";
import log from "electron-log";
import { UpdateServerResponse } from "@/common/client";

interface UpdateStatus extends UpdateServerResponse {
  updateAvailable: boolean;
}

// Removed GitHub API update functionality
// Update checks have been disabled to protect user privacy
async function checkUpdateFromGithub() {
  // Placeholder function - update checks are disabled
  log.info("Update checks are disabled to protect user privacy");
  return undefined;
}

async function checkUpdate(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  url: string = "http://localhost:3000/api/latest-release",
) {
  // const res = await (await fetch(url)).json();
  const res = await checkUpdateFromGithub();
  if (!res || !("latest" in res || "release_page" in res)) return undefined;
  const info = <UpdateServerResponse>res;
   return {
     ...info,
     updateAvailable: semver.gt(info.latest, app.getVersion()),
  } satisfies UpdateStatus;
}

export const Updater = {
  checkUpdate,
};
