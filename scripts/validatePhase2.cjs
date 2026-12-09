#!/usr/bin/env node

/**
 * Phase 2 Validation Script
 * Validates that all backend infrastructure is properly configured
 */

const https = require("https");

const WORKER_URL =
  process.env.WORKER_URL || "https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev"; // 👉 your Worker URL
const MAIN_FIREBASE_PROJECT = process.env.FIREBASE_PROJECT_ID || "your-firebase-project-id"; // 👉 your Firebase project

console.log("🔍 Phase 2 Backend Validation\n");
console.log("================================\n");

// Helper function to make HTTP requests
function makeRequest(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        let data = "";
        res.on("data", (chunk) => {
          data += chunk;
        });
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(data) });
          } catch (e) {
            resolve({ status: res.statusCode, data: data });
          }
        });
      })
      .on("error", reject);
  });
}

async function validateWorkerHealth() {
  console.log("1. Validating Worker Deployment...");
  try {
    const result = await makeRequest(`${WORKER_URL}/api/health`);

    if (result.status === 200 && result.data.status === "ok") {
      console.log("   ✅ Worker is deployed and healthy");

      if (result.data.firebaseProject === MAIN_FIREBASE_PROJECT) {
        console.log(
          `   ✅ Firebase project is correct: ${MAIN_FIREBASE_PROJECT}`
        );
      } else {
        console.log(
          `   ❌ Firebase project is WRONG: ${result.data.firebaseProject}`
        );
        console.log(`   Expected: ${MAIN_FIREBASE_PROJECT}`);
        return false;
      }

      if (result.data.stravaEnabled) {
        console.log("   ✅ Strava integration enabled");
      }

      console.log(`   ℹ️  Version: ${result.data.version}`);
      return true;
    } else {
      console.log(`   ❌ Worker health check failed: ${result.status}`);
      return false;
    }
  } catch (error) {
    console.log(`   ❌ Failed to connect to worker: ${error.message}`);
    return false;
  }
}

async function validateStravaEndpoints() {
  console.log("\n2. Validating Strava Endpoints...");

  // Test auth endpoint (should redirect)
  try {
    const result = await makeRequest(
      `${WORKER_URL}/api/strava/auth?userId=test123`
    );
    if (result.status === 302 || result.status === 307) {
      console.log("   ✅ Strava OAuth endpoint working (redirect detected)");
    } else {
      console.log(`   ⚠️  Unexpected status: ${result.status}`);
    }
  } catch (error) {
    console.log(`   ❌ Auth endpoint error: ${error.message}`);
  }

  // Test status endpoint (should return not connected)
  try {
    const result = await makeRequest(
      `${WORKER_URL}/api/strava/status?userId=test123`
    );
    if (result.status === 200) {
      console.log("   ✅ Strava status endpoint working");
      if (!result.data.connected) {
        console.log("   ℹ️  No connections yet (expected)");
      }
    }
  } catch (error) {
    console.log(`   ❌ Status endpoint error: ${error.message}`);
  }
}

function validateLocalFiles() {
  console.log("\n3. Validating Local Files...");
  const fs = require("fs");
  const path = require("path");

  const requiredFiles = [
    "src/shared/adaptiveTypes.ts",
    "src/react-app/utils/hrZones.ts",
    "src/react-app/utils/paceCalculator.ts",
    "src/react-app/utils/adaptiveAlgorithm.ts",
    "workers/src/strava.js",
    "workers/src/index.js",
    "workers/wrangler.toml",
    "workers/.dev.vars",
    "firestore.rules",
  ];

  let allPresent = true;
  requiredFiles.forEach((file) => {
    const filePath = path.join(process.cwd(), file);
    if (fs.existsSync(filePath)) {
      console.log(`   ✅ ${file}`);
    } else {
      console.log(`   ❌ Missing: ${file}`);
      allPresent = false;
    }
  });

  return allPresent;
}

function checkFirebaseConfig() {
  console.log("\n4. Checking Firebase Configuration...");
  const fs = require("fs");

  // Check wrangler.toml
  try {
    const wranglerConfig = fs.readFileSync("workers/wrangler.toml", "utf8");
    if (wranglerConfig.includes(MAIN_FIREBASE_PROJECT)) {
      console.log("   ✅ wrangler.toml has correct Firebase project");
    } else {
      console.log("   ❌ wrangler.toml has wrong Firebase project");
    }
  } catch (error) {
    console.log("   ❌ Could not read wrangler.toml");
  }

  // Check firestore.rules
  try {
    const rules = fs.readFileSync("firestore.rules", "utf8");
    if (rules.includes("stravaConnections")) {
      console.log("   ✅ firestore.rules includes Strava rules");
    } else {
      console.log("   ⚠️  firestore.rules missing Strava rules");
    }
  } catch (error) {
    console.log("   ❌ Could not read firestore.rules");
  }
}

function printManualSteps() {
  console.log("\n5. Manual Steps Required...\n");

  console.log("   📝 Deploy Firestore Rules:");
  console.log("      1. Go to: https://console.firebase.google.com");
  console.log("      2. Select: your main Firebase project");
  console.log("      3. Navigate: Firestore → Rules");
  console.log("      4. Copy rules from firestore.rules file");
  console.log('      5. Click "Publish"\n');

  console.log("   📝 Update Strava OAuth:");
  console.log("      1. Go to: https://www.strava.com/settings/api");
  console.log("      2. Find app: your Strava API app");
  console.log('      3. Update "Authorization Callback Domain":');
  console.log(
    "         localhost,runplan.run,YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev"
  );
  console.log("      4. Save changes\n");
}

function printSummary(workerValid, filesValid) {
  console.log("\n================================");
  console.log("📊 Validation Summary\n");

  if (workerValid && filesValid) {
    console.log("✅ Phase 2 Backend: DEPLOYED & VERIFIED");
    console.log("✅ All core files present");
    console.log("⏳ Manual steps required (see above)");
    console.log("\n🎉 Ready for Phase 3 frontend development!");
  } else {
    console.log("❌ Some issues found");
    console.log("⚠️  Review errors above and fix before proceeding");
  }

  console.log("\n================================\n");
}

// Run all validations
(async () => {
  const workerValid = await validateWorkerHealth();
  await validateStravaEndpoints();
  const filesValid = validateLocalFiles();
  checkFirebaseConfig();
  printManualSteps();
  printSummary(workerValid, filesValid);
})();
