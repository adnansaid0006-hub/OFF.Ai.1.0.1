#!/usr/bin/env bash
set -euo pipefail

# Build OFF.Ai.apk locally (requires Node 20+, Java 21, and ANDROID_HOME / Android SDK)
if ! command -v java >/dev/null 2>&1; then
  echo "Error: Java 21 is required. Install Temurin JDK 21 and retry."
  exit 1
fi
if [ -z "${ANDROID_HOME:-}" ] && [ -z "${ANDROID_SDK_ROOT:-}" ]; then
  echo "Error: ANDROID_HOME or ANDROID_SDK_ROOT is not set."
  exit 1
fi

echo "1/5 Building web app..."
npm run build

echo "2/5 Installing Capacitor 7 temporarily..."
npm install --no-save --legacy-peer-deps @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7

echo "3/5 Scaffolding Android project..."
rm -rf android
npx cap add android
npx cap sync android

echo "4/5 Generating OFF.Ai icons and updating AndroidManifest.xml..."
node -e '
const fs = require("fs");
const zlib = require("zlib");
const path = require("path");

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const t = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function encodePNG(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),
    chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))
  ]);
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function makeIcon(size, starScale, roundMask, filename) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = (size - 1) / 2, cy = (size - 1) / 2;
  const maxR = size * 0.62;
  const arm = size * starScale;
  const roundR = size * 0.49;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx, dy = y - cy;
      const r = Math.hypot(dx, dy);
      const t = clamp(1 - r / maxR, 0, 1);
      let red = 11 + Math.pow(t, 1.8) * 42;
      let green = 3 + Math.pow(t, 2.2) * 5;
      let blue = 5 + Math.pow(t, 2.0) * 10;
      const bloom = Math.exp(-(r * r) / (2 * (arm * 0.42) * (arm * 0.42)));
      red += bloom * 95; green += bloom * 10; blue += bloom * 22;
      const ax = Math.abs(dx) / arm;
      const ay = Math.abs(dy) / arm;
      const starDist = Math.pow(ax, 0.56) + Math.pow(ay, 0.56);
      const coreDist = ax + ay;
      const edge = 0.025 + 1.5 / size;
      const alphaStar = clamp((1 - starDist) / edge, 0, 1);
      const glowStar = clamp(Math.exp(-Math.max(0, starDist - 0.92) * 4.5), 0, 1) * 0.55;
      const alphaCore = clamp((0.46 - coreDist) / 0.28, 0, 1);
      if (glowStar > 0) { red += glowStar * 150; green += glowStar * 18; blue += glowStar * 42; }
      if (alphaStar > 0) {
        const sR = 255, sG = 30 + alphaCore * 135, sB = 66 + alphaCore * 120;
        red = red * (1 - alphaStar) + sR * alphaStar;
        green = green * (1 - alphaStar) + sG * alphaStar;
        blue = blue * (1 - alphaStar) + sB * alphaStar;
      }
      const alpha = roundMask ? clamp((roundR - r) * 1.2, 0, 1) * 255 : 255;
      const idx = (y * size + x) * 4;
      buf[idx] = clamp(Math.round(red), 0, 255);
      buf[idx + 1] = clamp(Math.round(green), 0, 255);
      buf[idx + 2] = clamp(Math.round(blue), 0, 255);
      buf[idx + 3] = Math.round(alpha);
    }
  }
  fs.mkdirSync(path.dirname(filename), { recursive: true });
  fs.writeFileSync(filename, encodePNG(size, size, buf));
}

const densities = { mdpi: [48, 108], hdpi: [72, 162], xhdpi: [96, 216], xxhdpi: [144, 324], xxxhdpi: [192, 432] };
for (const [d, [sz, fg]] of Object.entries(densities)) {
  const dir = `android/app/src/main/res/mipmap-${d}`;
  makeIcon(sz, 0.36, false, `${dir}/ic_launcher.png`);
  makeIcon(sz, 0.34, true, `${dir}/ic_launcher_round.png`);
  makeIcon(fg, 0.25, false, `${dir}/ic_launcher_foreground.png`);
}
fs.mkdirSync("android/app/src/main/res/values", { recursive: true });
fs.writeFileSync(
  "android/app/src/main/res/values/ic_launcher_background.xml",
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0b0305</color>\n</resources>\n`
);
const manifestPath = "android/app/src/main/AndroidManifest.xml";
let xml = fs.readFileSync(manifestPath, "utf8");
for (const perm of [
  "android.permission.INTERNET",
  "android.permission.ACCESS_NETWORK_STATE",
  "android.permission.RECORD_AUDIO",
  "android.permission.MODIFY_AUDIO_SETTINGS",
  "android.permission.CAMERA"
]) {
  if (!xml.includes(perm)) {
    xml = xml.replace("<application", `<uses-permission android:name="${perm}" />\n    <application`);
  }
}
if (!xml.includes("android:screenOrientation")) {
  xml = xml.replace("<activity", `<activity android:screenOrientation="fullUser"`);
}
fs.writeFileSync(manifestPath, xml);
'

echo "5/5 Compiling OFF.Ai.apk..."
chmod +x android/gradlew
./android/gradlew -p android assembleDebug
cp android/app/build/outputs/apk/debug/app-debug.apk ./OFF.Ai.apk
echo "Done! APK created at ./OFF.Ai.apk"
