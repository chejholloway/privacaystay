#!/usr/bin/env node

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

console.log("🚀 Setting up EAS Build for Vacation Rental Mobile App");

// Check if EAS CLI is installed
try {
  execSync("eas --version", { stdio: "ignore" });
  console.log("✅ EAS CLI is installed");
} catch (_error) {
  console.log("📦 Installing EAS CLI...");
  execSync("npm install -g eas-cli@latest", { stdio: "inherit" });
}

// Check if user is logged in
try {
  execSync("eas whoami", { stdio: "ignore" });
  console.log("✅ Already logged in to Expo");
} catch (_error) {
  console.log("🔐 Please log in to Expo:");
  execSync("eas login", { stdio: "inherit" });
}

// Initialize EAS project if not already done
const easrcPath = path.join(__dirname, "..", ".easrc");
if (!fs.existsSync(easrcPath)) {
  console.log("🏗️ Initializing EAS project...");
  execSync("eas project:init", {
    stdio: "inherit",
    cwd: path.join(__dirname, ".."),
  });
} else {
  console.log("✅ EAS project already initialized");
}

// Check build configuration
console.log("🔍 Validating build configuration...");
try {
  execSync("eas build:configure", {
    stdio: "inherit",
    cwd: path.join(__dirname, ".."),
  });
  console.log("✅ Build configuration is valid");
} catch (_error) {
  console.log("❌ Build configuration needs attention");
  process.exit(1);
}

// Create credentials if needed
console.log("🔑 Setting up credentials...");
console.log("For iOS: You may need to provide Apple Developer credentials");
console.log("For Android: You may need to generate a keystore");

console.log("\n🎉 EAS setup complete!");
console.log("\nNext steps:");
console.log(
  '1. Run "eas build --platform ios --profile preview" to build for iOS'
);
console.log(
  '2. Run "eas build --platform android --profile preview" to build for Android'
);
console.log("3. Set up GitHub secrets for automated builds:");
console.log("   - EXPO_TOKEN");
console.log("   - EAS_PROJECT_ID");
console.log("   - API_URL");
console.log("   - APPLE_ID, ASC_APP_ID, APPLE_TEAM_ID (for iOS)");
console.log("   - GOOGLE_SERVICE_ACCOUNT_KEY_PATH (for Android)");
