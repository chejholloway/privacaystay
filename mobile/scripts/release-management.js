#!/usr/bin/env node

const { execSync } = require("child_process");
const fs = require("fs");
const _path = require("path");

const RELEASE_TYPES = {
  patch: "patch",
  minor: "minor",
  major: "major",
  beta: "prerelease --preid=beta",
  alpha: "prerelease --preid=alpha",
};

function getCurrentVersion() {
  const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));
  return packageJson.version;
}

function updateAppConfig(newVersion) {
  const appConfigPath = "app.config.js";
  let appConfig = fs.readFileSync(appConfigPath, "utf8");

  // Update version
  appConfig = appConfig.replace(/version: '[^']*'/, `version: '${newVersion}'`);

  // Update build numbers
  const buildNumber = Date.now().toString().slice(-8);
  appConfig = appConfig.replace(
    /buildNumber: '[^']*'/,
    `buildNumber: '${buildNumber}'`
  );
  appConfig = appConfig.replace(
    /versionCode: \d+/,
    `versionCode: ${buildNumber}`
  );

  fs.writeFileSync(appConfigPath, appConfig);
  console.log(
    `✅ Updated app.config.js with version ${newVersion} and build number ${buildNumber}`
  );
}

function generateReleaseNotes(version) {
  try {
    const gitLog = execSync('git log --oneline -20 --pretty=format:"- %s"', {
      encoding: "utf8",
    });
    const releaseNotes = `# Release Notes - v${version}

## What's New

${gitLog}

## Build Information

- Version: ${version}
- Build Date: ${new Date().toISOString()}
- Platform: iOS & Android

## Installation

### iOS (TestFlight)
1. Open TestFlight app on your iOS device
2. Look for "Vacation Rental" app
3. Install the latest build

### Android (Internal Testing)
1. Check your email for Google Play testing invitation
2. Follow the link to join the testing program
3. Install from Google Play Store

## Feedback

Please report any issues or feedback through:
- GitHub Issues: [Create Issue](https://github.com/your-org/vacation-rental/issues)
- Email: mobile-feedback@vacationrental.com
`;

    fs.writeFileSync(`release-notes-v${version}.md`, releaseNotes);
    console.log(`✅ Generated release notes: release-notes-v${version}.md`);
    return releaseNotes;
  } catch (_error) {
    console.warn("⚠️ Could not generate git log for release notes");
    return `# Release Notes - v${version}\n\nNew version released.`;
  }
}

function createGitTag(version) {
  try {
    execSync(`git add .`);
    execSync(`git commit -m "chore: release v${version}"`);
    execSync(
      `git tag -a mobile-v${version} -m "Mobile app release v${version}"`
    );
    console.log(`✅ Created git tag: mobile-v${version}`);

    console.log("\n📤 To push the release:");
    console.log(`git push origin main`);
    console.log(`git push origin mobile-v${version}`);
  } catch (error) {
    console.warn("⚠️ Could not create git tag:", error.message);
  }
}

function main() {
  const args = process.argv.slice(2);
  const releaseType = args[0];

  if (!releaseType || !RELEASE_TYPES[releaseType]) {
    console.log("🚀 Mobile App Release Management");
    console.log("\nUsage: npm run release <type>");
    console.log("\nRelease types:");
    Object.keys(RELEASE_TYPES).forEach((type) => {
      console.log(
        `  ${type.padEnd(8)} - ${
          type === "patch"
            ? "Bug fixes"
            : type === "minor"
              ? "New features"
              : type === "major"
                ? "Breaking changes"
                : type === "beta"
                  ? "Beta release"
                  : "Alpha release"
        }`
      );
    });
    console.log("\nExamples:");
    console.log("  npm run release patch   # 1.0.0 -> 1.0.1");
    console.log("  npm run release minor   # 1.0.0 -> 1.1.0");
    console.log("  npm run release major   # 1.0.0 -> 2.0.0");
    console.log("  npm run release beta    # 1.0.0 -> 1.0.1-beta.0");
    return;
  }

  console.log(`🚀 Creating ${releaseType} release...`);

  const currentVersion = getCurrentVersion();
  console.log(`📋 Current version: ${currentVersion}`);

  // Update version using npm version
  const versionCommand = `npm version ${RELEASE_TYPES[releaseType]} --no-git-tag-version`;
  execSync(versionCommand);

  const newVersion = getCurrentVersion();
  console.log(`📋 New version: ${newVersion}`);

  // Update app configuration
  updateAppConfig(newVersion);

  // Generate release notes
  const _releaseNotes = generateReleaseNotes(newVersion);

  // Create git tag
  createGitTag(newVersion);

  console.log("\n🎉 Release preparation complete!");
  console.log("\nNext steps:");
  console.log("1. Review the changes and release notes");
  console.log("2. Push to trigger automated builds:");
  console.log("   git push origin main");
  console.log(`   git push origin mobile-v${newVersion}`);
  console.log("3. Monitor the GitHub Actions for build status");
  console.log("4. Test the builds in TestFlight/Google Play Internal Testing");
  console.log("5. Create a GitHub release when ready for production");
}

if (require.main === module) {
  main();
}
