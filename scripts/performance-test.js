#!/usr/bin/env node

/**
 * Performance testing script using Lighthouse CI
 * Run with: node scripts/performance-test.js
 */

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const LIGHTHOUSE_CONFIG = {
  ci: {
    collect: {
      url: ["http://localhost:3000"],
      numberOfRuns: 3,
      settings: {
        chromeFlags: "--no-sandbox --headless",
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.8 }],
        "categories:accessibility": ["error", { minScore: 0.9 }],
        "categories:best-practices": ["error", { minScore: 0.9 }],
        "categories:seo": ["error", { minScore: 0.9 }],
        "first-contentful-paint": ["error", { maxNumericValue: 2000 }],
        "largest-contentful-paint": ["error", { maxNumericValue: 4000 }],
        "cumulative-layout-shift": ["error", { maxNumericValue: 0.1 }],
        "total-blocking-time": ["error", { maxNumericValue: 300 }],
      },
    },
    upload: {
      target: "temporary-public-storage",
    },
  },
};

async function runPerformanceTest() {
  console.log("🚀 Starting performance test...");

  try {
    // Write Lighthouse CI config
    const configPath = path.join(process.cwd(), "lighthouserc.json");
    fs.writeFileSync(configPath, JSON.stringify(LIGHTHOUSE_CONFIG, null, 2));

    console.log("📊 Running Lighthouse CI...");

    // Run Lighthouse CI
    const _result = execSync("npx lhci autorun", {
      encoding: "utf8",
      stdio: "inherit",
    });

    console.log("✅ Performance test completed!");

    // Clean up
    if (fs.existsSync(configPath)) {
      fs.unlinkSync(configPath);
    }
  } catch (error) {
    console.error("❌ Performance test failed:", error.message);
    process.exit(1);
  }
}

// Bundle analysis
function analyzeBundles() {
  console.log("📦 Analyzing bundle sizes...");

  try {
    execSync("npx next build", { stdio: "inherit" });

    // Check if @next/bundle-analyzer is available
    try {
      execSync("npx next-bundle-analyzer", { stdio: "inherit" });
    } catch {
      console.log(
        "💡 Install @next/bundle-analyzer for detailed bundle analysis"
      );
      console.log("   npm install --save-dev @next/bundle-analyzer");
    }
  } catch (error) {
    console.error("❌ Bundle analysis failed:", error.message);
  }
}

// Main execution
async function main() {
  const args = process.argv.slice(2);

  if (args.includes("--bundle-only")) {
    analyzeBundles();
  } else if (args.includes("--lighthouse-only")) {
    await runPerformanceTest();
  } else {
    analyzeBundles();
    await runPerformanceTest();
  }
}

if (require.main === module) {
  main().catch(console.error);
}
