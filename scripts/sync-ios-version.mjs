// The iOS project keeps its version in the Xcode project file; this copies it there from package.json,
// with the same build number as the Android app (android/app/build.gradle). Run by `pnpm build:ios`.
import { readFileSync, writeFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const [major, minor, patch] = version.split('.').map(Number);
const file = 'ios/App/App.xcodeproj/project.pbxproj';
writeFileSync(file, readFileSync(file, 'utf8')
  .replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version};`)
  .replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${major * 10000 + minor * 100 + patch};`));
