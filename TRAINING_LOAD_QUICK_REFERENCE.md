# Training Load Analysis - Quick Reference Guide

**✨ NEW (November 2025)**: RunPlan now uses **zone-based TRIMP** (Training Impulse) from Strava heart rate streams for accurate training load calculation. No resting heart rate required!

---

## 🎯 What Days/Weeks Are Used in Calculations?

### **ATL (Acute Training Load) - 7-Day Window**
```
Uses: Last 7 days of training (including today)

Example (Today = Nov 6):
┌─────────────────────────────────────────────┐
│ Oct 31 │ Nov 1 │ Nov 2 │ Nov 3 │ Nov 4 │ Nov 5 │ Nov 6 │
│   Day 1│  Day 2│  Day 3│  Day 4│  Day 5│  Day 6│  Day 7│
└─────────────────────────────────────────────┘
  (Older workouts have less weight due to exponential decay)

Calculation: Exponentially weighted average of TRIMP scores
- Today's workout: 25% weight
- Yesterday's ATL: 75% weight
- Formula: ATL_today = (TRIMP_today × 0.25) + (ATL_yesterday × 0.75)
```

### **CTL (Chronic Training Load) - 42-Day Window**
```
Uses: Last 42 days of training (including today)

Example (Today = Nov 6):
┌──────────────────────────────────────────────────┐
│ Sept 26 → → → → → → → → → → → → → → → → → Nov 6 │
│  Day 1                               Day 42      │
│ (6 weeks ago)                       (today)      │
└──────────────────────────────────────────────────┘
  (Older workouts have much less weight)

Calculation: Exponentially weighted average of TRIMP scores
- Today's workout: 4.7% weight
- Yesterday's CTL: 95.3% weight
- Formula: CTL_today = (TRIMP_today × 0.047) + (CTL_yesterday × 0.953)
```

### **Why Exponentially Weighted?**

**Recent workouts matter MORE:**
```
7-Day ATL Example:
Day 7 (today):     100 TRIMP → 25% weight = 25 points
Day 6 (yesterday):  80 TRIMP → 19% weight = 15 points
Day 5:              90 TRIMP → 14% weight = 13 points
Day 4:              70 TRIMP → 11% weight =  8 points
Day 3:              60 TRIMP →  8% weight =  5 points
Day 2:              50 TRIMP →  6% weight =  3 points
Day 1 (7 days ago): 40 TRIMP →  4% weight =  2 points
                                  Total ATL = 71

Notice: Today's workout has 6x more impact than workout from 7 days ago!
```

**Long-term workouts fade slower:**
```
42-Day CTL Example:
Day 42 (today):      100 TRIMP → 4.7% weight
Day 41 (yesterday):   90 TRIMP → 4.5% weight
Day 35 (1 week ago):  80 TRIMP → 3.5% weight
Day 21 (3 weeks ago): 70 TRIMP → 2.0% weight
Day 7 (5 weeks ago):  60 TRIMP → 0.8% weight
Day 1 (6 weeks ago):  50 TRIMP → 0.2% weight

Notice: Even workouts from 6 weeks ago still contribute (slowly fading)
```

---

## 📊 The 4 Key Metrics - At a Glance

| Metric | What It Measures | Time Window | Your Value | Status |
|--------|------------------|-------------|------------|--------|
| **ATL** | Recent training stress (Fatigue) | **Last 7 days** | **110.3** | 🚨 Very High |
| **CTL** | Long-term fitness base | **Last 42 days** | **44.3** | ✅ Moderate |
| **TSB** | Freshness (CTL - ATL) | Calculated | **-66.0** | 🚨 Severely Overreached |
| **ACWR** | Injury risk (ATL ÷ CTL) | Calculated | **2.49** | 🚨 Very High Risk |

---

## 🎯 What Your Numbers Mean

### **ATL: 110.3** (Acute Training Load - Past 7 Days)
```
Range Guide:
0-50    = Low (recovery week)
50-100  = Moderate (normal training)
100-150 = High (building fitness)
150+    = Very High (⚠️ overtraining risk)

Your Status: HIGH - You trained hard this past week
```

### **CTL: 44.3** (Chronic Training Load - Past 42 Days)
```
Range Guide:
0-30   = Beginner (new runner or returning)
30-50  = Recreational (3-4 days/week)
50-80  = Intermediate (experienced runner)
80+    = Advanced (high mileage, competitive)

Your Status: RECREATIONAL - Moderate fitness base
```

### **TSB: -66.0** (Training Stress Balance)
```
Range Guide:
+20 to +30  = Very Fresh (race-ready) 🏁
+10 to +20  = Fresh (good for hard workouts) ✅
+5 to +10   = Slightly Fresh ✅
-10 to +5   = Balanced (ideal for training) ✅
-10 to -20  = Fatigued (normal training fatigue) ⚠️
-20 to -30  = Very Fatigued (recovery needed) ⚠️
-30 to -50  = Severely Fatigued (OVERREACHING) 🚨
-50 or lower = DANGER ZONE (overtraining) 🚨🚨

Your Status: -66 = SEVERELY OVERREACHED
Action: Immediate recovery required
```

### **ACWR: 2.49** (Acute:Chronic Workload Ratio)
```
Range Guide:
0.0-0.5  = Very Low (detraining)
0.5-0.8  = Low (under-training, can increase)
0.8-1.3  = ✅ SWEET SPOT (optimal training)
1.3-1.5  = Moderate Risk (⚠️ pushing hard)
1.5-2.0  = High Risk (🚨 2-4x injury risk)
2.0+     = Very High Risk (🚨 5-8x injury risk)

Your Status: 2.49 = VERY HIGH RISK
Injury Risk: 5-8x higher than normal
Action: Reduce volume immediately
```

---

## 🚨 Your Situation Summary

### **The Problem:**
```
ATL (110.3) is 2.5x higher than CTL (44.3)
↓
Your recent 7-day training is TOO HARD for your fitness level
↓
Result: TSB -66 (severe fatigue) + ACWR 2.49 (very high injury risk)
```

### **What Likely Happened:**
- ❌ Jumped from 20-25 miles/week → 50+ miles/week
- ❌ Increased weekly volume by 50-100%+ in one week
- ❌ Didn't allow fitness (CTL) to build gradually
- ❌ Classic "too much, too soon" scenario

### **The Risk:**
- 🚨 **80-90% chance of injury** in next 2-4 weeks if you continue
- 🚨 Possible injuries: stress fractures, tendinitis, muscle strains
- 🚨 Performance decline (too fatigued to run well)
- 🚨 Immune suppression (getting sick)
- 🚨 Mental burnout

---

## ✅ Immediate Action Plan (Next 4 Weeks)

### **Week 1 (Recovery Week - NOW)**
```
Monday-Tuesday:   Complete rest (no running)
Wednesday:        Test run - 20 min easy (if RHR normal)
Thursday:         20-30 min easy OR rest
Friday:           Rest
Saturday:         30 min easy
Sunday:           30-40 min easy

Total Miles: ~15-20 (50% reduction from peak)
All runs: Zone 1-2 only (fully conversational pace)

Target by end of week:
- ATL: 55-65 (down from 110)
- TSB: -40 to -30 (improving from -66)
```

### **Week 2 (Light Week)**
```
Miles: 25-30 (60% of peak)
Frequency: 4-5 easy runs
Intensity: Zone 1-2 only (no workouts)

Target by end of week:
- ATL: 45-55
- TSB: -30 to -20
- ACWR: 1.2-1.5
```

### **Week 3 (Moderate Week)**
```
Miles: 30-35 (70% of peak)
Frequency: 5 runs
Intensity: Mostly easy, ONE easy tempo/fartlek

Target by end of week:
- ATL: 50-60
- TSB: -20 to -10
- ACWR: 1.1-1.3
```

### **Week 4 (Resume Normal)**
```
Miles: 35-40 (80% of peak)
Frequency: 5-6 runs
Intensity: Resume normal training IF metrics look good

Target by end of week:
- ATL: 55-65
- TSB: -10 to 0
- ACWR: 0.9-1.1 ✅ SAFE ZONE
```

---

## 📊 Daily Monitoring

### **Every Morning (Before Getting Out of Bed):**

**1. Resting Heart Rate**
```
□ Take 60-second pulse
□ Compare to your 7-day average

Normal:   Within 5 bpm of baseline
Elevated: 5-8 bpm higher = monitor closely
High:     8+ bpm higher = REST DAY REQUIRED
```

**2. Wellness Score (Rate 1-10)**
```
□ Sleep Quality:      ___/10
□ Muscle Soreness:    ___/10 (10 = no soreness)
□ Mood/Energy:        ___/10
□ Motivation:         ___/10
□ Stress Level:       ___/10 (10 = no stress)

Total: ___/50

Score > 40 = Good to train
Score 35-40 = Easy day only
Score < 35 = Consider rest day
Score < 30 = REST DAY
```

---

## ⚠️ Warning Signs - STOP Training If:

### **Physical:**
- 🚨 Resting HR elevated 10+ bpm for 3+ days
- 🚨 Persistent muscle soreness (3+ days)
- 🚨 Recurring pain in same spot
- 🚨 Extreme fatigue that doesn't improve

### **Mental:**
- 🚨 Complete loss of motivation
- 🚨 Dreading workouts
- 🚨 Irritability, mood swings
- 🚨 Poor sleep despite fatigue

### **Performance:**
- 🚨 Cannot complete easy runs
- 🚨 Paces that felt easy now feel hard
- 🚨 Not recovering between workouts

**If you see 3+ warning signs → See a sports medicine doctor**

---

## 🎯 The Golden Rules (Prevent Future Overtraining)

### **Rule 1: The 10% Rule**
```
✅ Increase weekly mileage by MAX 10% per week

Example:
Week 1: 30 miles
Week 2: 33 miles (+10%)
Week 3: 36 miles (+10%)
Week 4: 25 miles (recovery week -30%)
Week 5: 40 miles
```

### **Rule 2: The 3:1 Build-Rest Cycle**
```
✅ 3 weeks building → 1 week recovery

Week 1: 100% (base week)
Week 2: 105% (+5%)
Week 3: 110% (+5% more)
Week 4: 60-70% (recovery week) ← CRITICAL
```

### **Rule 3: Keep ACWR in Sweet Spot**
```
✅ Target ACWR: 0.8-1.3

Too Low (<0.8):  Increase training 5-10%
Sweet Spot:      Continue as planned ✅
Too High (>1.3): Reduce by 10-20% or take rest day
Dangerous (>1.5): Recovery week needed 🚨
```

### **Rule 4: Respect Negative TSB**
```
✅ Don't stay below -20 for more than 2 weeks

TSB 0 to -10:   Normal training state
TSB -10 to -20: Heavy training (1-2 weeks max)
TSB -20 to -30: Overreaching (recovery week needed)
TSB < -30:      DANGER - immediate rest required
```

---

## 📅 Example Training Week Breakdown

### **How ATL/CTL Change Day-by-Day:**

**Current Status (Nov 6):**
- ATL: 110.3
- CTL: 44.3
- TSB: -66.0

**Recovery Week Projection:**

| Day | Workout | TRIMP | ATL | CTL | TSB | Status |
|-----|---------|-------|-----|-----|-----|--------|
| **Nov 7 (Mon)** | Rest | 0 | 83 | 44 | -39 | Improving |
| **Nov 8 (Tue)** | Rest | 0 | 62 | 43 | -19 | Much better |
| **Nov 9 (Wed)** | 20 min easy | 30 | 54 | 43 | -11 | Good! |
| **Nov 10 (Thu)** | Rest | 0 | 41 | 43 | +2 | Fresh! |
| **Nov 11 (Fri)** | 30 min easy | 45 | 44 | 43 | -1 | Balanced |
| **Nov 12 (Sat)** | 40 min easy | 60 | 48 | 44 | -4 | Normal |
| **Nov 13 (Sun)** | 40 min easy | 60 | 51 | 44 | -7 | Normal |

**End of Week:**
- ATL dropped from 110 → 51 (53% reduction) ✅
- CTL stable at 44 (maintained fitness) ✅
- TSB improved from -66 → -7 (HUGE improvement) ✅

**Key Insight:** Rest days make ATL drop FAST while CTL stays stable!

---

## 🔍 Quick Interpretation Chart

### **"Is My Training Load Safe?"**

```
Check Your ACWR:

┌─────────────────────────────────────────────────┐
│ ACWR < 0.8     │ Safe but under-training        │
│                │ Action: Can increase 5-10%     │
├─────────────────────────────────────────────────┤
│ ACWR 0.8-1.3   │ ✅ SWEET SPOT                  │
│                │ Action: Continue current plan  │
├─────────────────────────────────────────────────┤
│ ACWR 1.3-1.5   │ ⚠️ Moderate risk               │
│                │ Action: Monitor closely        │
├─────────────────────────────────────────────────┤
│ ACWR 1.5-2.0   │ 🚨 High risk (2-4x injury)     │
│                │ Action: Reduce 20-30%          │
├─────────────────────────────────────────────────┤
│ ACWR > 2.0     │ 🚨 Very high (5-8x injury)     │
│ (YOU ARE HERE) │ Action: RECOVERY WEEK NOW      │
└─────────────────────────────────────────────────┘

Your ACWR: 2.49 → IMMEDIATE ACTION REQUIRED
```

---

## 📱 Quick Decision Tree

### **"Should I Run Today?"**

```
START HERE
↓
Check Resting HR
│
├─ Normal (within 5 bpm) → Continue
│  ↓
│  Check TSB
│  │
│  ├─ TSB > -20 → ✅ Normal training
│  ├─ TSB -20 to -30 → ⚠️ Easy run only
│  └─ TSB < -30 → 🚨 REST or very easy
│
└─ Elevated (8+ bpm) → 🚨 REST DAY
   ↓
   Check Wellness Score
   │
   ├─ Score < 35 → REST
   └─ Score > 40 → Light activity OK
```

### **Your Current Decision (Nov 6):**
```
Resting HR: [Check yours]
TSB: -66.0 (< -30)
ACWR: 2.49 (> 2.0)

Decision: 🚨 REST for 2-3 days, then very easy runs only
```

---

## 🎯 Recovery Timeline

### **What to Expect:**

**Week 1:**
```
Days 1-2:   Feel tired, possibly sore
Days 3-4:   Starting to feel better
Days 5-7:   Energy returning, less soreness

Metrics:    ATL dropping fast, TSB improving
```

**Week 2:**
```
Feeling:    Much better, wanting to run more
Caution:    ⚠️ Don't increase too fast!
Metrics:    TSB around -20 to -30

Action:     Stick to easy runs, resist temptation
```

**Week 3:**
```
Feeling:    Almost back to normal
Metrics:    TSB around -10 to -20
Action:     Can add ONE quality workout
```

**Week 4:**
```
Feeling:    Fully recovered
Metrics:    TSB around 0, ACWR 0.9-1.1
Action:     Resume normal training
```

---

## 📊 Benchmark Values by Runner Type

### **CTL (Fitness) Benchmarks:**

| Runner Type | Typical CTL | Weekly Miles | Training Frequency |
|-------------|-------------|--------------|-------------------|
| Beginner | 20-30 | 10-20 | 3-4 days/week |
| Recreational | 30-50 | 20-35 | 4-5 days/week |
| Intermediate | 50-80 | 35-55 | 5-6 days/week |
| Advanced | 80-120 | 55-80 | 6-7 days/week |
| Elite | 120+ | 80-120+ | 7+ days/week |

**You:** CTL 44 = **Recreational** (can support ~30 miles/week comfortably)

### **Safe Volume Capacity by CTL:**

```
CTL 30 → Max sustainable: 20-25 miles/week
CTL 40 → Max sustainable: 25-35 miles/week ← YOU
CTL 50 → Max sustainable: 35-45 miles/week
CTL 60 → Max sustainable: 45-55 miles/week
CTL 70 → Max sustainable: 55-65 miles/week
```

**Your Situation:**
- Current CTL: 44 → Can sustain ~30 miles/week
- Recent ATL: 110 → Equivalent to ~55 miles/week
- **You jumped 2 fitness levels in one week!**

---

## 🏃‍♂️ Long-Term Building Strategy

### **Goal: Safely Increase CTL from 44 → 60 (Over 8-12 Weeks)**

**Phase 1: Recovery (Weeks 1-4)**
```
Focus:  Rebuild from overtraining
Miles:  15 → 20 → 25 → 30
CTL:    44 → 44 (maintain)
ACWR:   Keep < 1.3
```

**Phase 2: Base Building (Weeks 5-8)**
```
Focus:  Gradual mileage increase
Miles:  30 → 33 → 36 → 25 (recovery)
CTL:    44 → 48 → 52 → 52
ACWR:   0.9-1.1 (sweet spot)
```

**Phase 3: Consolidation (Weeks 9-12)**
```
Focus:  Stabilize new fitness level
Miles:  35 → 38 → 40 → 28 (recovery)
CTL:    52 → 56 → 60 → 60
ACWR:   0.8-1.2
```

**Result:**
- CTL increases from 44 → 60 (+36%)
- Can now safely handle 45-50 mile weeks
- Built sustainable fitness without injury

---

## ❓ Quick FAQs

**Q: How long to recover from TSB -66?**
A: 3-6 weeks of reduced training. Week 1-2: rest/easy, Week 3-4: light training, Week 5-6: normal.

**Q: Can I still run with negative TSB?**
A: Yes if TSB > -20. Your TSB -66 requires immediate rest days.

**Q: What's the ideal ACWR?**
A: 0.8-1.3 = sweet spot. 1.0 = perfect balance.

**Q: How fast can I build CTL?**
A: 3-8 points per month safely. Rush it = injury risk.

**Q: Should I track this daily?**
A: Yes! Check RHR and TSB every morning. Adjust training based on metrics.

---

## 📞 When to Get Professional Help

**See a Doctor if:**
- 🚨 TSB < -50 for 2+ weeks with no improvement
- 🚨 Resting HR elevated >10 bpm for 5+ days
- 🚨 Persistent pain/injuries
- 🚨 Extreme fatigue despite rest
- 🚨 Frequent illness

**See a Running Coach if:**
- ⚠️ You regularly exceed safe ACWR
- ⚠️ You don't know how to structure training
- ⚠️ You want personalized guidance
- ⚠️ You have specific race goals

---

## 🎯 Your Checklist for Today

**Immediate Actions:**
```
□ Rest today and tomorrow (no running)
□ Sleep 8+ hours tonight
□ Measure resting heart rate tomorrow morning
□ Drink extra water (hydration aids recovery)
□ Review your training log (identify what caused spike)
□ Plan Week 1 recovery week (15-20 miles max)
□ Set reminder to check TSB in 7 days
```

**This Week's Goals:**
```
□ Reduce ATL from 110 → 50-60
□ Improve TSB from -66 → -30 to -20
□ Keep ACWR below 1.5
□ All runs at conversational pace (Zone 1-2)
□ Total miles: 50% reduction
```

---

## 📚 Key Resources

**For More Detail:**
- Read full guide: `TRAINING_LOAD_GUIDE.md`
- Recovery tracker: `RECOVERY_TRACKING_SPREADSHEET.xlsx`
- Project docs: `CLAUDE.md`

**Scientific Sources:**
- Gabbett (2016): ACWR and injury prevention
- Bannister (1991): Fitness-fatigue model
- Foster (1998): Monitoring training load

---

## 💪 Final Message

**Your Current Metrics:**
```
ATL:  110.3 → Very High (past 7 days too hard)
CTL:  44.3  → Moderate (fitness base too low)
TSB:  -66.0 → CRITICAL (severely overreached)
ACWR: 2.49  → DANGER (5-8x injury risk)
```

**What This Means:**
- You're at very high risk for injury
- Your body needs immediate recovery
- This is 100% fixable with 3-6 weeks of smart training

**Action Required:**
- ✅ Rest 2-3 days starting NOW
- ✅ Follow the 4-week recovery plan
- ✅ Monitor daily (RHR, wellness, TSB)
- ✅ Be patient - recovery takes time

**Remember:**
> "Training stress only builds fitness when paired with adequate recovery. Right now, you need recovery more than training."

**You've got this! Take the recovery seriously and you'll come back stronger. 💪**

---

**Quick Reference v1.0** | Last Updated: November 6, 2025 | RunPlan Training Load System
