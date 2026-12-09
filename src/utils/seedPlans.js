/**
 * Seed Script for Community Running Plans
 *
 * This script populates Firestore with 100 realistic sample running plans
 * to demonstrate the community sharing feature.
 *
 * IMPORTANT: Run this script ONLY ONCE during initial setup!
 *
 * To run this script:
 * 1. Make sure you have Node.js installed
 * 2. Install Firebase Admin SDK: npm install firebase-admin
 * 3. Download your Firebase service account key from Firebase Console
 * 4. Update the serviceAccount path below
 * 5. Run: node src/utils/seedPlans.js
 */

const admin = require("firebase-admin");

// TODO: Download your service account key from Firebase Console
// Firebase Console > Project Settings > Service Accounts > Generate New Private Key
const serviceAccount = require("./path-to-your-firebase-service-account-key.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

// Sample data pools
const planNames = [
  "West Highland Way Race Prep",
  "Highland Fling Ultra Training",
  "Edinburgh Marathon Build",
  "Ben Nevis Ultra Challenge",
  "Glasgow Half Marathon",
  "Loch Ness Marathon Plan",
  "Scottish 100K Endurance",
  "Cairngorms Trail Ultra",
  "Devil o' the Highlands Prep",
  "Speyside Way Ultra",
  "Rob Roy Challenge Training",
  "Fife Coastal Path 117",
  "London Marathon Sub-3",
  "Boston Marathon BQ",
  "Berlin Marathon Speed",
  "Chicago Marathon Fall",
  "New York Marathon Build",
  "Paris Marathon Spring",
  "Tokyo Marathon Winter",
  "Comrades Ultra Marathon",
  "Western States 100",
  "Ultra Trail Mont Blanc",
  "Hardrock 100 Training",
  "Badwater 135 Prep",
  "Leadville 100 Build",
  "Couch to 5K Advanced",
  "Parkrun PR Training",
  "10K Speed Demon",
  "Half Marathon Beginner",
  "Marathon First Timer",
  "Sub-20 5K Plan",
  "Sub-45 10K Build",
  "Sub-90 Half Marathon",
  "Sub-3:30 Marathon",
  "Sub-4:00 Marathon",
  "Trail Running Intro",
  "Mountain Ultra Prep",
  "50 Miler Training",
  "100 Miler Base Build",
  "Back-to-Back Long Runs",
  "High Mileage Marathon",
  "Low Mileage 5K",
  "Recovery Run Focus",
  "Speed Work Intensive",
  "Hill Training Specialist",
  "Tempo Run Master",
  "Long Slow Distance",
  "Interval Training Pro",
  "Fartlek Focus Plan",
  "Heart Rate Zone Training",
  "Power-Based Running",
  "MAF Method Training",
  "80/20 Running Plan",
  "Hansons Marathon Method",
  "Pfitzinger Advanced",
  "Daniels Running Formula",
  "VDOT-Based Training",
  "Race Season Prep",
  "Multi-Race Build",
  "Spring Marathon Season",
  "Fall Race Calendar",
  "Summer 5K Series",
  "Winter Base Building",
  "Taper and Peak Plan",
  "Recovery Week Focus",
  "Build Phase Intensive",
  "Peak Performance Plan",
  "Maintenance Running",
  "Return from Injury",
  "Comeback Training",
  "Age Group Competitive",
  "Masters Runner Plan",
  "Ultra Running Beginner",
  "Trail Marathon Prep",
  "Skyrunning Training",
  "Vertical Kilometer Prep",
  "Fastpacking Plan",
  "Self-Supported Ultra",
  "Stage Race Training",
  "Multi-Day Event Prep",
  "24-Hour Race Build",
  "6-Hour Time Trial",
  "12-Hour Ultra Plan",
  "Fixed-Time Event Prep",
  "Backyard Ultra Training",
  "Last One Standing Prep",
  "Road to Trail Transition",
  "Trail to Road Speed",
  "Cross Country Season",
  "Track Season Build",
  "Road Race Specialist",
  "All-Terrain Runner",
  "Urban Marathon Training",
  "Rural Ultra Prep",
  "Coastal Path Challenge",
  "Mountain Ridge Training",
  "Desert Ultra Prep",
  "Arctic Challenge Plan",
  "Tropical Ultra Training",
  "High Altitude Prep",
];

const authorNames = [
  "Sarah MacLeod",
  "James Robertson",
  "Emma Fraser",
  "Liam Campbell",
  "Sophie Anderson",
  "Callum Stewart",
  "Isla Murray",
  "Duncan MacKenzie",
  "Fiona Reid",
  "Hamish Grant",
  "Moira Thomson",
  "Angus MacDonald",
  "Kirsty Wilson",
  "Ewan Miller",
  "Catriona Ross",
  "Fraser Brown",
  "Ailsa Scott",
  "Gregor Young",
  "Heather Morrison",
  "Ross Mitchell",
  "Jennifer Walker",
  "Michael Hughes",
  "Laura Thompson",
  "David Edwards",
  "Rachel Green",
  "Thomas White",
  "Emily Harris",
  "Christopher Lee",
  "Jessica Martin",
  "Daniel Clark",
  "Hannah Lewis",
  "Andrew Robinson",
  "Olivia Hall",
  "Matthew Allen",
  "Grace Wright",
  "Joseph King",
  "Charlotte Moore",
  "Benjamin Taylor",
  "Amelia Jackson",
  "Samuel Davies",
  "Lily Evans",
  "Oliver Turner",
  "Megan Phillips",
  "Jack Parker",
  "Chloe Cooper",
  "William Bailey",
  "Sophie Bell",
  "Alexander Murphy",
  "Isabella Morgan",
  "George Richardson",
];

const descriptions = [
  "Comprehensive training plan focusing on elevation gain and technical terrain for mountain ultras.",
  "Balanced approach mixing road and trail running with emphasis on building endurance gradually.",
  "Speed-focused plan with interval sessions and tempo runs to improve race pace.",
  "Beginner-friendly schedule with gradual mileage increases and recovery weeks built in.",
  "Advanced training featuring high weekly volume and back-to-back long runs.",
  "Heart rate zone-based training following the 80/20 principle for optimal adaptation.",
  "Trail running plan emphasizing hill repeats and vertical gain preparation.",
  "Marathon-specific plan with race-pace workouts and strategic taper period.",
  "Ultra distance preparation with focus on nutrition and mental toughness.",
  "5K speed development plan with track workouts and VO2max intervals.",
  "Progressive build from 5K to 10K distance with structured progression.",
  "Half marathon plan balancing speed work with endurance development.",
  "Conservative approach suitable for first-time marathoners with injury prevention focus.",
  "Time-efficient training for busy runners with quality over quantity emphasis.",
  "Multi-peak plan for racing multiple events across a season.",
  "Recovery-focused plan for returning from injury or extended break.",
  "Base building phase for establishing aerobic foundation.",
  "Peak phase training with high-intensity workouts and race simulation.",
  "Maintenance plan for off-season fitness retention.",
  "Taper strategy for optimal race day performance.",
  "Cross-training integration with swimming and cycling supplements.",
  "Strength and conditioning emphasis alongside running volume.",
  "Minimal running plan using quality sessions over junk miles.",
  "High mileage approach for experienced marathoners seeking PRs.",
  "Trail marathon preparation with technical terrain practice.",
  "50K ultra introduction with manageable weekly volume.",
  "100K ultra build with back-to-back long run weekends.",
  "50-mile ultra training featuring night running practice.",
  "100-mile ultra preparation with cutoff time considerations.",
  "Multi-day stage race training with recovery between efforts.",
  "Fastpacking plan combining hiking and running techniques.",
  "Self-supported ultra training with gear and nutrition testing.",
  "Mountain skyrunning plan emphasizing vertical gain.",
  "Flat and fast marathon plan for road PR attempts.",
  "Mixed terrain approach for all-weather running adaptability.",
  "Urban marathon training navigating city streets and parks.",
  "Rural ultra preparation for remote and exposed conditions.",
  "Coastal path ultra with consideration for wind and weather.",
  "Desert ultra training with heat acclimatization protocols.",
  "Cold weather marathon prep with winter adaptation.",
  "Age-group competitive plan for masters runners.",
  "Youth running development for teenage athletes.",
  "Women-specific training considering menstrual cycle impacts.",
  "Pregnancy and postpartum return to running guide.",
  "Senior runner plan with injury prevention priority.",
  "Adaptive running plan for para-athletes.",
  "Time-crunched training for 3-4 sessions per week.",
  "High-frequency training with daily running approach.",
  "Doubles training featuring two runs per day.",
  "Quality over quantity with 4-day training week.",
  "6-day training week with active recovery emphasis.",
  "7-day training week for high-volume marathoners.",
  "Run-walk method for beginners and injury recovery.",
  "Continuous running build from walk-run intervals.",
  "Negative split training for smart race execution.",
  "Even pace strategy for consistent marathon performance.",
  "Variable pace training with surge and recovery practice.",
  "Threshold training focused on lactate threshold improvement.",
  "VO2max development with high-intensity intervals.",
  "Aerobic capacity building through zone 2 emphasis.",
  "Anaerobic training for short distance speed.",
  "Endurance foundation for ultra distance events.",
  "Periodization plan with distinct training phases.",
  "Linear progression with steady volume increases.",
  "Block periodization with focused training blocks.",
  "Conjugate method training with varied stimuli.",
  "Polarized training with hard and easy day extremes.",
  "Pyramidal training with moderate middle ground.",
  "Threshold-based training around critical velocity.",
  "MAF method strict aerobic development.",
  "Lydiard-style base and peak phases.",
  "Daniels VDOT training zones methodology.",
  "Pfitzinger high mileage approach.",
  "Hansons marathon method cumulative fatigue.",
  "Galloway run-walk-run method.",
  "FIRST 3-day training week quality plan.",
  "Jack Daniels running formula adaptation.",
  "Pete Magill masters running approach.",
  "Hal Higdon novice marathon plan.",
  "Couch to 5K progression program.",
  "None to run beginner development.",
  "Parkrun performance improvement plan.",
  "Local 5K series race preparation.",
  "Regional championship competitive build.",
  "National qualifier training program.",
  "International competition preparation.",
  "Olympic trials marathon build.",
  "World championships ultra selection.",
  "Age group world records attempt.",
  "Course record pursuit training.",
  "Personal best focused plan.",
  "Time goal oriented training.",
  "Place goal competitive strategy.",
  "Participation and completion focus.",
  "Enjoyment and health emphasis.",
  "Social running group-based plan.",
  "Solo running self-sufficiency training.",
  "Running club integration program.",
  "Online community accountability plan.",
  "Self-coached structured approach.",
  "Coach-guided personalized training.",
];

// Helper function to generate random date in the past 2-3 weeks
function getRandomUploadDate() {
  const now = new Date();
  const daysAgo = Math.floor(Math.random() * 21); // 0-20 days ago
  const date = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  return date.toISOString();
}

// Helper function to generate realistic vote counts
function getVoteCounts(age, experienceLevel) {
  const ageInDays =
    (Date.now() - new Date(age).getTime()) / (1000 * 60 * 60 * 24);

  // More recent plans have fewer votes
  const maxVotes = Math.max(5, Math.floor(50 - ageInDays * 2));

  // Experience level affects popularity
  const levelMultiplier = {
    Beginner: 1.2,
    Intermediate: 1.0,
    Advanced: 0.8,
    Elite: 0.6,
  };

  const baseUp = Math.floor(
    Math.random() * maxVotes * levelMultiplier[experienceLevel]
  );
  const baseDown = Math.floor(Math.random() * (baseUp * 0.3)); // Generally fewer downvotes

  return { thumbsUp: baseUp, thumbsDown: baseDown };
}

// Helper function to generate download count
function getDownloadCount(votes, age) {
  const netScore = votes.thumbsUp - votes.thumbsDown;
  const ageInDays =
    (Date.now() - new Date(age).getTime()) / (1000 * 60 * 60 * 24);

  // Downloads correlate with positive score and age
  const baseDownloads = Math.max(0, netScore * 2 + Math.floor(ageInDays * 3));
  const variation = Math.floor(Math.random() * 10);

  return Math.max(0, baseDownloads + variation);
}

// Helper function to generate mock plan data
function generateMockPlanData(experienceLevel) {
  const weeks = [12, 16, 20, 26][Math.floor(Math.random() * 4)];
  const distances = {
    Beginner: ["5K", "10K", "Half Marathon"],
    Intermediate: ["10K", "Half Marathon", "Marathon", "50K"],
    Advanced: ["Marathon", "50K", "50 Mile", "100K"],
    Elite: ["50 Mile", "100K", "100 Mile"],
  };

  const raceDistance =
    distances[experienceLevel][
      Math.floor(Math.random() * distances[experienceLevel].length)
    ];

  return {
    id: Date.now().toString() + Math.random(),
    name: `${raceDistance} Training Plan`,
    raceDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0],
    raceDistance,
    maxHeartRate: 180 + Math.floor(Math.random() * 20),
    experienceLevel,
    trainingDays: [4, 5, 6, 7][Math.floor(Math.random() * 4)],
    weeks: Array(weeks)
      .fill(null)
      .map((_, i) => ({
        weekNumber: i + 1,
        phase: i < weeks * 0.6 ? "Build" : i < weeks * 0.85 ? "Peak" : "Taper",
        totalMiles: 20 + Math.floor(Math.random() * 40),
      })),
  };
}

// Main seed function
async function seedPlans() {
  console.log("Starting to seed community plans...\n");

  try {
    const experienceLevels = ["Beginner", "Intermediate", "Advanced", "Elite"];
    const plans = [];

    // Generate 100 plans
    for (let i = 0; i < 100; i++) {
      const experienceLevel =
        experienceLevels[Math.floor(Math.random() * experienceLevels.length)];
      const uploadDate = getRandomUploadDate();
      const votes = getVoteCounts(uploadDate, experienceLevel);
      const downloads = getDownloadCount(votes, uploadDate);
      const planData = generateMockPlanData(experienceLevel);

      const totalRuns = Math.floor(
        planData.weeks.length * planData.trainingDays * 0.8
      );
      const workoutTypes = [
        "Easy Run",
        "Tempo Run",
        "Intervals",
        "Long Run",
        "Hill Repeats",
      ];
      const week1Preview = Array(3)
        .fill(null)
        .map(
          () => workoutTypes[Math.floor(Math.random() * workoutTypes.length)]
        )
        .join(", ");

      const plan = {
        planName: planNames[i % planNames.length],
        authorName: authorNames[i % authorNames.length],
        experienceLevel,
        description: descriptions[i % descriptions.length],
        uploadDate,
        thumbsUp: votes.thumbsUp,
        thumbsDown: votes.thumbsDown,
        downloads,
        weeks: planData.weeks.length,
        preview: {
          week1: week1Preview,
          totalRuns,
        },
        planData,
        uploaderId: `seed_user_${i}`,
      };

      plans.push(plan);

      // Add to Firestore
      await db.collection("runningPlans").add(plan);

      console.log(
        `✓ Added plan ${i + 1}/100: ${plan.planName} by ${plan.authorName}`
      );

      // Add small delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    console.log("\n✅ Successfully seeded 100 community plans!");
    console.log("\nDistribution:");

    const distribution = plans.reduce((acc, plan) => {
      acc[plan.experienceLevel] = (acc[plan.experienceLevel] || 0) + 1;
      return acc;
    }, {});

    Object.entries(distribution).forEach(([level, count]) => {
      console.log(`  ${level}: ${count} plans`);
    });

    const totalVotes = plans.reduce(
      (sum, p) => sum + p.thumbsUp + p.thumbsDown,
      0
    );
    const totalDownloads = plans.reduce((sum, p) => sum + p.downloads, 0);

    console.log(`\nTotal votes: ${totalVotes}`);
    console.log(`Total downloads: ${totalDownloads}`);
    console.log("\n🎉 Seeding complete! Check your Firebase Console.");
  } catch (error) {
    console.error("❌ Error seeding plans:", error);
  } finally {
    process.exit(0);
  }
}

// Run the seed function
seedPlans();
