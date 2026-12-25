import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const adConfigPath = path.join(root, "src", "adConfig.ts");
const manifestPath = path.join(root, "android", "app", "src", "main", "AndroidManifest.xml");
const stringsPath = path.join(root, "android", "app", "src", "main", "res", "values", "strings.xml");

if (!fs.existsSync(adConfigPath)) {
  console.error("Missing src/adConfig.ts");
  process.exit(1);
}

const configText = fs.readFileSync(adConfigPath, "utf8");
const appIdMatch = configText.match(/export const ADMOB_APP_ID\s*=\s*["']([^"']+)["']/);
if (!appIdMatch) {
  console.error("Could not read ADMOB_APP_ID from src/adConfig.ts");
  process.exit(1);
}
const admobAppId = appIdMatch[1].trim();

if (!fs.existsSync(manifestPath)) {
  console.log(
    `[admob:sync] Android project not generated yet. Run "npx cap add android" first, then run "npm run admob:sync" to inject APPLICATION_ID (${admobAppId}).`
  );
  process.exit(0);
}

// 1. Ensure strings.xml contains admob_app_id matching src/adConfig.ts
fs.mkdirSync(path.dirname(stringsPath), { recursive: true });
let stringsXml = fs.existsSync(stringsPath)
  ? fs.readFileSync(stringsPath, "utf8")
  : '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n</resources>\n';

const stringTag = `<string name="admob_app_id">${admobAppId}</string>`;
if (/<string\s+name="admob_app_id">[\s\S]*?<\/string>/.test(stringsXml)) {
  stringsXml = stringsXml.replace(/<string\s+name="admob_app_id">[\s\S]*?<\/string>/, stringTag);
} else {
  stringsXml = stringsXml.replace(/<\/resources>/, `    ${stringTag}\n</resources>`);
}
fs.writeFileSync(stringsPath, stringsXml, "utf8");

// 2. Ensure AndroidManifest.xml declares com.google.android.gms.ads.APPLICATION_ID
let manifestXml = fs.readFileSync(manifestPath, "utf8");
const metaTag =
  '        <meta-data\n            android:name="com.google.android.gms.ads.APPLICATION_ID"\n            android:value="@string/admob_app_id" />';

if (manifestXml.includes('android:name="com.google.android.gms.ads.APPLICATION_ID"')) {
  manifestXml = manifestXml.replace(
    /<meta-data[\s\S]*?android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"[\s\S]*?\/>/,
    metaTag.trim()
  );
} else if (manifestXml.includes("</application>")) {
  manifestXml = manifestXml.replace("</application>", `${metaTag}\n    </application>`);
}
fs.writeFileSync(manifestPath, manifestXml, "utf8");

console.log(`[admob:sync] Synced ADMOB_APP_ID (${admobAppId}) into AndroidManifest.xml and strings.xml.`);
