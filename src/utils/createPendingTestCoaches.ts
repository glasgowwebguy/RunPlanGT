import { collection, addDoc, setDoc, doc } from "firebase/firestore";
// @ts-ignore
import { coachDb } from "../react-app/config/firebase-coach";

// Creates 3 pending test coaches in Firestore for admin approval testing
export async function createPendingTestCoaches() {
  const now = new Date().toISOString();

  const pendingCoaches = [
    {
      email: "sarah.test@example.com",
      name: "Sarah MacLeod",
      phone: "+44 7700 900123",
      location: "Edinburgh, Scotland",
      avatar: "SM",
      bio: "Former GB international and qualified UKA coach specializing in marathon and ultra preparation. I focus on building strong aerobic foundations while preventing injury through smart progression.",
      specialties: ["Marathon", "Ultra", "Trail Running"],
      credentials: ["UKA Level 3", "RRCA Certified", "Sports Science BSc"],
      experience: "15+ years coaching runners of all levels",
      responseTime: "Within 24 hours",
      price: 20,
      rating: 0,
      reviewCount: 0,
      status: "pending",
      subscriptionStatus: null,
      stripeAccountId: "acct_test_sarah123",
      stripeAccountComplete: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      email: "duncan.test@example.com",
      name: "Duncan MacKenzie",
      phone: "+44 7700 900456",
      location: "Glasgow, Scotland",
      avatar: "DM",
      bio: "Speed specialist helping runners break personal bests from 5K to half marathon. My approach combines structured speed work with proper recovery to maximize performance gains.",
      specialties: ["5K", "10K", "Half Marathon"],
      credentials: ["UKA Level 2", "Running Fitness Leader"],
      experience: "10+ years coaching club and competitive runners",
      responseTime: "Within 48 hours",
      price: 18,
      rating: 0,
      reviewCount: 0,
      status: "pending",
      subscriptionStatus: null,
      stripeAccountId: "acct_test_duncan456",
      stripeAccountComplete: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      email: "emma.test@example.com",
      name: "Emma Thompson",
      phone: "+44 7700 900789",
      location: "Manchester, England",
      avatar: "ET",
      bio: "Endurance coach with a passion for helping beginners complete their first marathon. I believe in gradual progression and injury prevention, having coached over 200 runners to successful race finishes.",
      specialties: ["Marathon", "Half Marathon", "Beginners"],
      credentials: [
        "UKA Level 2",
        "First Aid Certified",
        "Sports Nutrition Advisor",
      ],
      experience: "8+ years coaching recreational runners",
      responseTime: "Within 24 hours",
      price: 17,
      rating: 0,
      reviewCount: 0,
      status: "pending",
      subscriptionStatus: null,
      stripeAccountId: "acct_test_emma789",
      stripeAccountComplete: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  console.log("Creating pending test coaches in Firestore...");

  for (const coach of pendingCoaches) {
    try {
      // Use email as document ID (without @ and .)
      const docId = coach.email.replace("@", "_").replace(/\./g, "_");
      await setDoc(doc(coachDb, "coaches", docId), coach);
      console.log(`✅ Created: ${coach.name} (${coach.email})`);
    } catch (error) {
      console.error(`❌ Error creating ${coach.name}:`, error);
    }
  }

  console.log("\n✅ All pending test coaches created!");
  console.log(
    "📍 Go to Admin Panel → Login → You should see 3 pending coaches"
  );
  console.log("🔑 Admin password: the VITE_ADMIN_PASSWORD value in .env.local\n");
}

// Note: This function is now called from the UI (SeedPage component)
// The auto-execution code has been removed to prevent browser errors
