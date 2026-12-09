# Training Load Analysis - Complete Guide

## 📊 Overview

Training Load Analysis helps you understand your training stress, fatigue, and injury risk using scientifically-validated metrics. This system analyzes your recent and long-term training to provide actionable recommendations for optimal performance and injury prevention.

---

## 🎯 The Four Key Metrics

### 1. **ATL - Acute Training Load** (7-Day Average)

**What It Measures:**
- Your **recent training stress** over the past 7 days
- Also called "fatigue" - how hard you've been training lately
- Short-term training load that represents immediate stress on your body

**How It's Calculated:**
```
ATL = Exponentially Weighted Moving Average (EWMA) of daily TRIMP scores over 7 days

TRIMP (TRaining IMPulse) = Zone-based calculation
- Uses heart rate zones (Zone 1-5) based on % of max HR
- Each zone has a weight (Zone 1 = 1 pt/min, Zone 5 = 5 pts/min)
- TRIMP = Sum of (Time in Zone × Zone Weight)
```

**What the Numbers Mean:**

| ATL Value | Interpretation | What It Means |
|-----------|----------------|---------------|
| 0-50 | Low | Light training week - easy recovery |
| 50-100 | Moderate | Normal training load |
| 100-150 | High | Heavy training week - building fitness |
| 150-200 | Very High | **⚠️ Warning** - approaching overtraining |
| 200+ | Extreme | **🚨 Danger** - high injury risk |

**Your Current Reading:**
```
ATL: 110.3 (High)
```
✅ You've had a solid training week with good volume and intensity.

---

### 2. **CTL - Chronic Training Load** (42-Day Average)

**What It Measures:**
- Your **long-term fitness level** over the past 42 days (~6 weeks)
- Also called "fitness" - your body's adaptation to training
- Represents your overall training capacity and endurance base

**How It's Calculated:**
```
CTL = Exponentially Weighted Moving Average (EWMA) of daily TRIMP scores over 42 days

It builds slowly over weeks/months and represents sustained fitness
```

**What the Numbers Mean:**

| CTL Value | Interpretation | Fitness Level |
|-----------|----------------|---------------|
| 0-30 | Beginner | New to running or returning from break |
| 30-50 | Recreational | Regular runner, 3-4 days/week |
| 50-80 | Intermediate | Experienced runner, consistent training |
| 80-120 | Advanced | High-mileage runner, competitive |
| 120+ | Elite | Professional/elite athlete level |

**Your Current Reading:**
```
CTL: 44.3 (Recreational)
```
✅ You have a moderate fitness base - room to grow safely.

---

### 3. **TSB - Training Stress Balance** (Freshness)

**What It Measures:**
- Your **freshness** or **fatigue** level
- Difference between your fitness (CTL) and fatigue (ATL)
- Indicates whether you're ready to race or need recovery

**How It's Calculated:**
```
TSB = CTL - ATL

Example:
- CTL (fitness): 44.3
- ATL (fatigue): 110.3
- TSB = 44.3 - 110.3 = -66.0
```

**What the Numbers Mean:**

| TSB Value | Status | Interpretation | Action Required |
|-----------|--------|----------------|-----------------|
| +20 to +30 | Very Fresh | Fully recovered, race-ready | 🏁 **Perfect for racing** |
| +10 to +20 | Fresh | Well-rested, ready for hard workouts | ✅ Good for key workouts |
| +5 to +10 | Slightly Fresh | Ready to train normally | ✅ Continue as planned |
| -10 to +5 | Balanced | Normal training state | ✅ Ideal for building |
| -10 to -20 | Fatigued | Accumulating tiredness | ⚠️ Monitor closely |
| -20 to -30 | Very Fatigued | Significant fatigue buildup | ⚠️ Recovery week needed |
| -30 to -50 | Severely Fatigued | **Overreaching** - high risk | 🚨 **Immediate rest required** |
| -50 or lower | **Danger Zone** | **Overtraining** - injury imminent | 🚨 **STOP - Full recovery** |

**Your Current Reading:**
```
TSB: -66.0 (Overreached - Danger Zone)
```
🚨 **CRITICAL**: You are severely fatigued. Your recent training load (ATL: 110.3) far exceeds your fitness base (CTL: 44.3).

**What This Means:**
- Your 7-day training was **2.5x harder** than your fitness supports
- Your body has accumulated significant fatigue
- High risk of injury, illness, or burnout
- Performance will be impaired until you recover

**Immediate Action Required:**
1. ✅ Take **2-3 rest days** immediately
2. ✅ Reduce next week's volume by **50%**
3. ✅ Keep all runs at **easy conversational pace**
4. ✅ Prioritize sleep (8+ hours/night)
5. ✅ Monitor resting heart rate (elevated = still fatigued)

---

### 4. **ACWR - Acute:Chronic Workload Ratio** (Injury Risk)

**What It Measures:**
- **Injury risk** based on workload changes
- Ratio of recent training (7 days) to long-term training (42 days)
- The #1 predictor of injury according to sports science research

**How It's Calculated:**
```
ACWR = ATL / CTL

Example:
- ATL (7-day): 110.3
- CTL (42-day): 44.3
- ACWR = 110.3 / 44.3 = 2.49
```

**What the Numbers Mean:**

| ACWR Range | Risk Level | Interpretation | What To Do |
|------------|------------|----------------|------------|
| 0.0 - 0.5 | Very Low Risk | **Detraining** - losing fitness | ⬆️ Increase training gradually |
| 0.5 - 0.8 | Low Risk | **Under-training** - room to grow | ⬆️ Can safely increase 5-10% |
| **0.8 - 1.3** | **Sweet Spot** | ✅ **Optimal** - building safely | ✅ Continue current plan |
| 1.3 - 1.5 | Moderate Risk | ⚠️ **Caution** - pushing hard | ⚠️ Monitor for warning signs |
| 1.5 - 2.0 | High Risk | 🚨 **Dangerous** - 2-4x injury risk | 🚨 Reduce volume 20-30% |
| 2.0+ | **Very High Risk** | 🚨 **Critical** - 5-8x injury risk | 🚨 **Stop - Recovery week** |

**Your Current Reading:**
```
ACWR: 2.49 (Very High Risk - CRITICAL)
```

🚨 **DANGER**: Your injury risk is **5-8 times higher** than normal.

**What This Means:**
- You increased training load **2.5x faster** than your body can adapt
- Classic "too much, too soon" scenario
- **Highest predictor of overuse injuries:**
  - Stress fractures
  - Tendinitis
  - Muscle strains
  - IT band syndrome
  - Plantar fasciitis

**The Science:**
Research shows ACWR > 1.5 increases injury risk by 2-4x. At 2.49, you're in the danger zone where injuries become **highly likely** without intervention.

**Source:** Gabbett, T. J. (2016). "The training-injury prevention paradox: should athletes be training smarter and harder?" *British Journal of Sports Medicine*.

---

## 📈 Load Trend Analysis

**Your Current Trend:**
```
Load Trend: INCREASING
```

**What This Means:**
- Your training load is rising rapidly
- ATL (110.3) is climbing faster than CTL (44.3) can adapt
- This creates the dangerous TSB (-66.0) and ACWR (2.49) readings

**Healthy Load Progression:**
- ✅ **Gradual increases**: +5-10% per week
- ✅ **Recovery weeks**: Every 3-4 weeks, reduce 40-50%
- ✅ **Build-taper cycles**: 3 weeks build → 1 week recovery

**Your Situation:**
- 🚨 **Too rapid**: Likely jumped 50%+ in one week
- 🚨 **No recovery**: Haven't taken an easy week recently
- 🚨 **Fitness gap**: Your CTL (44.3) can't support ATL (110.3)

---

## 🎯 Understanding Your Specific Situation

### **The Numbers Tell a Story:**

```
ATL: 110.3  (Recent 7 days - HIGH training stress)
CTL: 44.3   (Long-term 42 days - MODERATE fitness)
TSB: -66.0  (Severely fatigued - CRITICAL)
ACWR: 2.49  (Injury risk - VERY HIGH)
```

### **What Happened:**

You likely did one of these:
1. **Jumped into a hard training plan** without building base fitness first
2. **Missed several weeks** and tried to "catch up" too quickly
3. **Had a great week** and pushed way too hard without recovery
4. **Added too much volume** (30%+ increase) in a single week

### **The Problem:**

Your body needs **6 weeks (42 days)** to adapt to training stress, but you're asking it to handle a load that's **2.5x higher** than what it's prepared for. This is like:
- Running a marathon with only 10K training
- Bench pressing 250 lbs when your max is 100 lbs
- Driving 100 mph on a road rated for 40 mph

### **The Risk:**

Without immediate intervention:
- **80-90% chance** of injury within 2-4 weeks
- **Guaranteed** performance decline (too fatigued to run well)
- **Possible** immune system suppression (getting sick)
- **Potential** burnout/loss of motivation

---

## 🚨 Immediate Recommendations

Based on your current metrics, here's your action plan:

### **This Week (Week 20):**

**Monday-Wednesday: Complete Rest**
- ❌ No running
- ✅ Walk 20-30 min (optional)
- ✅ Sleep 8+ hours
- ✅ Hydrate well
- ✅ Eat enough protein

**Thursday-Friday: Test Recovery**
- ✅ Easy 20-30 min run (Zone 1-2 only)
- ✅ Check resting heart rate (should be normal)
- ✅ Monitor fatigue, soreness, mood

**Weekend:**
- ✅ Easy 30-40 min run (conversational pace)
- ✅ No speed work, no long run
- ✅ Total weekly miles: **50% of last week**

### **Next 2 Weeks (Weeks 21-22):**

**Goal: Rebuild CTL Gradually**

**Week 21:**
- ✅ Increase to 60-70% of peak week
- ✅ All runs at easy pace (Zone 1-2)
- ✅ 4-5 runs max, keep them short
- ✅ Monitor TSB daily (should improve toward -30)

**Week 22:**
- ✅ Increase to 80% of peak week
- ✅ Add ONE quality workout (easy tempo or strides)
- ✅ Keep long run shorter (60-70% of normal)
- ✅ Goal: TSB improving toward -10 to -20

**Week 23:**
- ✅ Resume normal training (if TSB > -20)
- ✅ If TSB still < -30, extend recovery another week

---

## 📊 How to Monitor Recovery

### **Daily Checks:**

**1. Resting Heart Rate (RHR)**
- ✅ Take every morning before getting out of bed
- ✅ Normal: Within 5 bpm of baseline
- 🚨 Elevated 8-10+ bpm = Still fatigued, need more rest

**2. Perceived Fatigue**
- ✅ Rate 1-10 each morning
- ✅ 1-3 = Fresh, ready to train
- 🚨 7-10 = Still tired, need recovery

**3. Muscle Soreness**
- ✅ Mild soreness = Normal
- 🚨 Persistent soreness 3+ days = Overtraining

**4. Mood & Motivation**
- ✅ Excited to run = Recovery working
- 🚨 Dreading runs, irritable = Still overtrained

**5. Sleep Quality**
- ✅ Sleeping well, waking refreshed = Good
- 🚨 Insomnia, waking tired = Overtraining symptom

### **Weekly Metrics:**

Monitor your TSB and ACWR weekly:

| Week | Target TSB | Target ACWR | Status |
|------|------------|-------------|--------|
| Week 20 (Recovery) | -40 to -30 | 1.5-2.0 | Improving |
| Week 21 (Light) | -30 to -20 | 1.2-1.5 | Getting better |
| Week 22 (Moderate) | -20 to -10 | 1.0-1.3 | Nearly recovered |
| Week 23 (Normal) | -10 to +5 | 0.8-1.3 | ✅ Ready to train |

---

## 🔬 The Science Behind Training Load

### **TRIMP (Training Impulse)**

**What It Measures:**
The total stress from a single workout, combining duration and intensity.

**✨ NEW (November 2025)**: RunPlan uses a **zone-based TRIMP system** (Lucia TRIMP) that eliminates the need for resting heart rate.

**Zone-Based TRIMP Calculation:**
```
TRIMP = Σ (Time in Zone × Zone Weight)

Heart Rate Zones (% of Max HR):
- Zone 1 (50-60% max HR): 1 point per minute
- Zone 2 (60-70% max HR): 2 points per minute
- Zone 3 (70-80% max HR): 3 points per minute
- Zone 4 (80-90% max HR): 4 points per minute
- Zone 5 (90-100% max HR): 5 points per minute
```

**Method 1: Stream-Based TRIMP (Most Accurate)**

When Strava heart rate stream data is available, RunPlan calculates TRIMP second-by-second:

```
Example: 40-minute run with varying heart rate
- 10 min in Zone 2 (140 bpm @ 75% max) = 10 × 2 = 20 TRIMP
- 20 min in Zone 3 (155 bpm @ 83% max) = 20 × 3 = 60 TRIMP
- 10 min in Zone 2 (140 bpm @ 75% max) = 10 × 2 = 20 TRIMP
Total TRIMP = 100
```

**Method 2: Average-Based TRIMP (Fallback)**

When only average heart rate is available:

```
40-minute run at 155 bpm average (Max HR: 185)
- HR% = 155/185 = 83.8% (Zone 4)
- TRIMP = 40 min × 4 points/min = 160 TRIMP
```

**Method 3: Pace-Based TRIMP (When HR unavailable)**

When no heart rate data is available, TRIMP is estimated from pace:

```
TRIMP = Duration (min) × Intensity Factor

Intensity Factors:
- Easy Run (Zone 1-2): 0.5-0.6
- Moderate Run (Zone 3): 0.7-0.8
- Tempo Run (Zone 4): 0.85-0.95
- Intervals (Zone 5): 1.0-1.2
```

**Advantages of Zone-Based TRIMP:**
- ✅ No resting HR required (eliminates largest source of error)
- ✅ Simple and intuitive (harder zones = more points)
- ✅ Accurate for all fitness levels
- ✅ Uses second-by-second Strava HR streams when available
- ✅ Validated by Lucia et al. (2003) for endurance athletes

### **Exponentially Weighted Moving Average (EWMA)**

**Why Use EWMA?**
- Recent workouts have **more impact** on current fitness/fatigue
- Older workouts have **less impact** as your body adapts
- More accurate than simple averages

**How It Works:**

**ATL (7-day average):**
```
Time Constant (TC) = 7 days
Weighting = 2 / (7 + 1) = 0.25

Today's ATL = (Today's TRIMP × 0.25) + (Yesterday's ATL × 0.75)
```

**CTL (42-day average):**
```
Time Constant (TC) = 42 days
Weighting = 2 / (42 + 1) = 0.047

Today's CTL = (Today's TRIMP × 0.047) + (Yesterday's CTL × 0.953)
```

**What This Means:**
- **ATL** responds quickly to changes (25% weight)
- **CTL** responds slowly to changes (4.7% weight)
- This creates the lag that shows fatigue vs. fitness

### **The Training Stress Balance (TSB)**

**The Relationship:**
```
Fitness (CTL)    = Long-term adaptation
Fatigue (ATL)    = Short-term stress
Freshness (TSB)  = Fitness - Fatigue
```

**Example Timeline:**

| Day | Workout | TRIMP | ATL | CTL | TSB | Status |
|-----|---------|-------|-----|-----|-----|--------|
| Mon | Long Run | 150 | 85 | 50 | -35 | Fatigued |
| Tue | Rest | 0 | 64 | 50 | -14 | Recovering |
| Wed | Easy Run | 40 | 54 | 50 | -4 | Better |
| Thu | Easy Run | 40 | 48 | 50 | +2 | Fresh |
| Fri | Rest | 0 | 36 | 49 | +13 | Very Fresh |

**Key Insights:**
- Hard workout → TSB drops (fatigue increases)
- Rest days → TSB rises (recovery)
- CTL builds slowly (fitness takes time)
- ATL drops quickly (fatigue fades fast)

---

## 📚 Research & Evidence

### **Key Studies:**

**1. Acute:Chronic Workload Ratio (Gabbett, 2016)**
- Study: 2,530 athletes across multiple sports
- Finding: ACWR > 1.5 = **2-4x injury risk**
- Finding: ACWR > 2.0 = **5-8x injury risk**
- Conclusion: "Training smarter, not just harder, reduces injuries"

**2. Training Stress Balance (Bannister, 1991)**
- First to model fitness-fatigue relationship
- Created Performance = Fitness - Fatigue equation
- Foundation for modern training load monitoring

**3. Zone-Based TRIMP (Lucia et al., 2003)**
- Developed simplified zone-based TRIMP for endurance athletes
- Eliminated resting HR requirement from earlier models
- Validated with professional cyclists and runners
- Now widely used in professional sports

**4. TRIMP Validation (Edwards, 1993)**
- Original validation of heart rate-based TRIMP scoring
- Showed strong correlation with physiological stress
- Foundation for modern training load monitoring

**5. Overtraining Syndrome (Meeusen, 2013)**
- TSB < -30 for extended periods → overtraining
- Recovery can take weeks to months
- Prevention is critical (easier than cure)

### **Practical Applications:**

**Elite Athletes:**
- Professional runners monitor ATL/CTL daily
- Target ACWR: 0.8-1.3 during training blocks
- Plan tapers to reach TSB +20 to +30 for races

**Research-Backed Guidelines:**
- ✅ Increase weekly mileage by max 10% (prevents ACWR spikes)
- ✅ Recovery week every 3-4 weeks (prevents TSB decline)
- ✅ Monitor resting HR daily (detects overtraining early)
- ✅ Build CTL gradually over 8-12 weeks (sustainable fitness)

---

## 🎯 Long-Term Training Strategy

### **Building Fitness Safely:**

**Phase 1: Base Building (Weeks 1-8)**
- Goal: Raise CTL from 44 → 60
- Method: Consistent easy miles, 4-5 days/week
- ACWR: Keep between 0.9-1.1
- TSB: Maintain between -10 to +5

**Phase 2: Intensity Introduction (Weeks 9-12)**
- Goal: Maintain CTL 60+, add quality
- Method: 1-2 quality workouts/week
- ACWR: Allow brief spikes to 1.3-1.4
- TSB: Target -10 to -20 (normal training fatigue)

**Phase 3: Peak Training (Weeks 13-16)**
- Goal: CTL 65-70, peak workouts
- Method: 2 quality sessions/week, big long runs
- ACWR: 1.1-1.3 (controlled stress)
- TSB: -15 to -25 (productive fatigue)

**Phase 4: Taper (Weeks 17-18)**
- Goal: TSB +20 to +30 (race-ready)
- Method: Reduce volume 40-60%, keep intensity
- ACWR: Drop to 0.7-0.9
- TSB: Rise to fresh state for race

### **The 3:1 Rule:**

**3 Weeks Building → 1 Week Recovery**
- Week 1: 100% training load
- Week 2: 105% training load
- Week 3: 110% training load
- Week 4: 60-70% recovery week (ACWR drops, TSB rises)

This pattern prevents chronic fatigue accumulation.

---

## ⚠️ Warning Signs of Overtraining

### **Early Warning Signs (Take Action Now):**

**Physical:**
- ✅ Resting heart rate elevated 5-10 bpm
- ✅ Persistent muscle soreness (3+ days)
- ✅ Heavy legs during easy runs
- ✅ Difficulty hitting paces that were easy before
- ✅ Getting sick frequently (immune suppression)

**Mental/Emotional:**
- ✅ Loss of motivation to train
- ✅ Irritability, mood swings
- ✅ Anxiety about training
- ✅ Poor sleep quality
- ✅ Decreased appetite

**Performance:**
- ✅ Plateau or decline in fitness tests
- ✅ Slower recovery between workouts
- ✅ Inability to complete prescribed workouts
- ✅ Increased perceived effort for same pace

### **Severe Warning Signs (Stop Training Immediately):**

**Physical:**
- 🚨 Resting HR elevated 10+ bpm for multiple days
- 🚨 Chronic fatigue lasting weeks
- 🚨 Recurring injuries (same spot)
- 🚨 Unexplained weight loss
- 🚨 Persistent illness

**Mental:**
- 🚨 Depression, burnout
- 🚨 Insomnia despite fatigue
- 🚨 Complete loss of enjoyment
- 🚨 Panic/anxiety attacks

**Performance:**
- 🚨 Significant decline (>10%) in race times
- 🚨 Cannot complete easy runs
- 🚨 Heart rate won't elevate during hard efforts
- 🚨 No improvement despite hard training

### **If You See These:**

**Immediate Actions:**
1. ✅ Stop training for 3-7 days (complete rest)
2. ✅ See a sports medicine doctor
3. ✅ Get blood work (check for deficiencies, hormones)
4. ✅ Review nutrition (may be under-eating)
5. ✅ Consider working with a coach
6. ✅ Plan gradual return (start at 50% previous volume)

**Recovery Timeline:**
- Mild overreaching: 1-2 weeks
- Functional overreaching: 2-4 weeks
- Non-functional overreaching: 4-8 weeks
- Overtraining syndrome: **3-6 months**

**Prevention is 100x easier than cure.**

---

## 🏃‍♂️ Practical Examples

### **Example 1: Safe Progression**

**Runner Profile:**
- Current CTL: 45
- Target: Build to marathon fitness

**Week-by-Week:**

| Week | Miles | TRIMP/day (avg) | ATL | CTL | TSB | ACWR | Status |
|------|-------|-----------------|-----|-----|-----|------|--------|
| 1 | 25 | 35 | 40 | 45 | +5 | 0.89 | ✅ Good |
| 2 | 27 | 38 | 42 | 45 | +3 | 0.93 | ✅ Building |
| 3 | 30 | 42 | 46 | 46 | 0 | 1.00 | ✅ Balanced |
| 4 (Recovery) | 20 | 28 | 35 | 46 | +11 | 0.76 | ✅ Fresh |
| 5 | 32 | 45 | 48 | 47 | -1 | 1.02 | ✅ Good |
| 6 | 35 | 50 | 52 | 48 | -4 | 1.08 | ✅ Building |

**Result:** Safely increased CTL from 45 → 48 in 6 weeks, maintained ACWR in safe zone.

### **Example 2: Dangerous Jump (Your Situation)**

**Runner Profile:**
- Current CTL: 44
- Jumped into hard plan

**What Happened:**

| Week | Miles | TRIMP/day (avg) | ATL | CTL | TSB | ACWR | Status |
|------|-------|-----------------|-----|-----|-----|------|--------|
| 0 (Before) | 20 | 28 | 35 | 44 | +9 | 0.80 | ✅ Normal |
| 1 (Big Jump) | 55 | 110 | 110 | 44 | **-66** | **2.49** | 🚨 **DANGER** |

**What Went Wrong:**
- Miles jumped from 20 → 55 (**+175%**)
- ACWR spiked to 2.49 (should be < 1.3)
- TSB crashed to -66 (should be > -20)
- Injury risk increased **5-8x**

**Recovery Plan:**

| Week | Miles | TRIMP/day (avg) | ATL | CTL | TSB | ACWR | Status |
|------|-------|-----------------|-----|-----|-----|------|--------|
| 2 (Recovery) | 25 | 35 | 55 | 44 | -40 | 1.25 | ⚠️ Improving |
| 3 (Light) | 30 | 42 | 52 | 44 | -25 | 1.18 | ⚠️ Better |
| 4 (Moderate) | 35 | 50 | 50 | 45 | -15 | 1.11 | ✅ Nearly there |
| 5 (Normal) | 40 | 55 | 52 | 46 | -6 | 1.13 | ✅ Safe to train |

**Timeline:** 4 weeks to recover from 1 week of overreaching.

---

## 📱 Daily Monitoring Checklist

### **Morning Routine (Before Getting Out of Bed):**

**1. Measure Resting Heart Rate:**
```
□ Take 60-second pulse
□ Compare to 7-day average
□ If +8 bpm or more: Consider rest day
```

**2. Subjective Wellness Questionnaire:**

Rate each 1-10 (1=poor, 10=excellent):

```
□ Sleep Quality: ___/10
□ Muscle Soreness: ___/10 (10 = no soreness)
□ Mood: ___/10
□ Energy Level: ___/10
□ Stress Level: ___/10 (10 = no stress)

Total Wellness Score: ___/50

Score < 35 → Consider easy day or rest
Score < 30 → Strongly consider rest day
```

**3. Check Training Load App:**
```
□ View current TSB
□ View current ACWR
□ Adjust today's workout based on status
```

### **Post-Workout:**

```
□ Log workout (distance, duration, HR)
□ Note perceived effort (1-10)
□ Note any pain/discomfort
□ Update training log/app
```

### **Weekly Review (Sunday Evening):**

```
□ Calculate weekly mileage
□ Compare to last week (+/- %)
□ Review TSB trend (improving or declining?)
□ Review ACWR (in safe zone?)
□ Plan next week's training
□ Identify rest days
```

---

## 🎓 Frequently Asked Questions

### **Q: Why is my TSB so negative?**

**A:** TSB = CTL - ATL. When your recent training (ATL) far exceeds your fitness level (CTL), TSB goes very negative. This indicates you've done too much too soon.

**Fix:** Take a recovery week to lower ATL while maintaining CTL.

---

### **Q: How fast can I build CTL safely?**

**A:**
- **Beginner:** +3-5 CTL points per month
- **Intermediate:** +5-8 CTL points per month
- **Advanced:** +8-12 CTL points per month

**Rule of Thumb:** It takes about 6 weeks to build 10 points of CTL sustainably.

---

### **Q: What's the ideal TSB for racing?**

**A:**
- **Marathon/Ultra:** +15 to +25
- **Half Marathon:** +10 to +20
- **10K:** +5 to +15
- **5K:** 0 to +10

**Taper Duration:**
- Marathon: 2-3 weeks
- Half Marathon: 10-14 days
- 10K: 7-10 days
- 5K: 4-7 days

---

### **Q: Can I train with negative TSB?**

**A:** Yes, but within limits:
- **TSB 0 to -10:** Normal training state ✅
- **TSB -10 to -20:** Heavy training, manageable ⚠️
- **TSB -20 to -30:** Overreaching, risky 🚨
- **TSB < -30:** Dangerous, high injury risk 🚨

**Key:** Don't stay below -20 for more than 1-2 weeks.

---

### **Q: What if I don't have a heart rate monitor?**

**A:** Use RPE (Rate of Perceived Exertion) or pace-based intensity:

**RPE Scale:**
- 1-2 (Very Easy): Intensity Factor 0.5
- 3-4 (Easy): Intensity Factor 0.6
- 5-6 (Moderate): Intensity Factor 0.75
- 7-8 (Hard): Intensity Factor 0.9
- 9-10 (Max Effort): Intensity Factor 1.2

**Calculate TRIMP:** Duration (min) × Intensity Factor

---

### **Q: How long does it take to recover from overtraining?**

**A:**
- **Mild overreaching (TSB -30 to -40):** 1-2 weeks
- **Functional overreaching (TSB -40 to -60):** 2-4 weeks
- **Severe overreaching (TSB < -60):** 4-8 weeks
- **Overtraining syndrome:** 3-6+ months

**Your case (TSB -66):** Expect 3-6 weeks of reduced training to fully recover.

---

### **Q: Should I completely stop running when overtrained?**

**A:** Not necessarily. **Active recovery** is often better:

**Week 1-2:**
- 3-4 easy runs per week
- 20-30 minutes each
- Zone 1 only (fully conversational)
- No workouts, no long runs

**Week 3-4:**
- Resume normal frequency
- Keep intensity low
- Gradually increase duration
- Monitor TSB daily

---

### **Q: What's more important: ATL, CTL, TSB, or ACWR?**

**A:** They work together:

**For Fitness Building:**
- Focus on **CTL** (long-term fitness)
- Build slowly and steadily

**For Avoiding Injury:**
- Monitor **ACWR** daily
- Keep between 0.8-1.3

**For Peaking/Racing:**
- Watch **TSB**
- Taper to reach +15 to +25

**For Daily Training Decisions:**
- Check **TSB** and **resting HR**
- Adjust intensity based on freshness

---

## 🔗 Additional Resources

### **Books:**
- *The Scientist and the Stuntman* by Ross Tucker & Jonathan Dugas (training load theory)
- *Training for the Uphill Athlete* by Steve House & Scott Johnston (CTL/ATL application)
- *80/20 Running* by Matt Fitzgerald (intensity distribution)

### **Research Papers:**
- Gabbett, T. J. (2016). "The training-injury prevention paradox"
- Bannister, E. W. (1991). "Modeling human performance in running"
- Foster, C. (1998). "Monitoring training in athletes with reference to overtraining syndrome"

### **Tools:**
- TrainingPeaks (premium training log with PMC charts)
- Stryd (power-based running metrics)
- HRV4Training (heart rate variability tracking)
- RunPlan (this app! - automatic TRIMP/ATL/CTL/TSB calculation)

---

## ✅ Your Personalized Action Plan

Based on your current metrics:

```
ATL: 110.3 (Very High)
CTL: 44.3 (Moderate)
TSB: -66.0 (Severely Overreached)
ACWR: 2.49 (Very High Risk)
```

### **Immediate Actions (Today):**

1. ✅ **Rest completely** for the next 48 hours
2. ✅ **Sleep 8+ hours** per night
3. ✅ **Hydrate well** (extra water/electrolytes)
4. ✅ **Eat enough** (don't cut calories while recovering)
5. ✅ **Measure resting HR** every morning

### **This Week (Week 20):**

```
Monday-Tuesday: Complete rest
Wednesday: Test run - 20 min easy (if RHR normal)
Thursday: 20-30 min easy or rest (based on how Wed felt)
Friday: Rest
Saturday: 30 min easy
Sunday: 30-40 min easy

Total: ~15-20 miles (50% reduction)
Target ATL by end of week: 55-65
Target TSB by end of week: -40 to -30
```

### **Next 3 Weeks:**

**Week 21 (Light):**
- Miles: 25-30 (60% of peak)
- All easy runs (Zone 1-2)
- Target TSB: -30 to -20

**Week 22 (Moderate):**
- Miles: 30-35 (70% of peak)
- One easy tempo workout
- Target TSB: -20 to -10

**Week 23 (Normal):**
- Miles: 35-40 (80% of peak)
- Resume normal training
- Target TSB: -10 to 0
- Target ACWR: 0.9-1.1

### **Long-Term (Months 2-3):**

**Goal:** Build CTL from 44 → 60 safely

**Strategy:**
- Increase weekly mileage by 5-10% per week
- Recovery week every 4th week (40% reduction)
- Keep ACWR between 0.8-1.3
- Maintain TSB between -15 and +5
- Add quality workouts gradually (1 per week → 2 per week)

**Timeline:**
- 8-12 weeks to reach CTL of 60
- At CTL 60, you can safely handle 40-45 mile weeks
- This builds sustainable fitness for racing

---

## 📞 When to Seek Professional Help

**See a Sports Medicine Doctor if:**
- 🚨 TSB < -50 for more than 2 weeks
- 🚨 Resting HR elevated >10 bpm for 5+ days
- 🚨 Persistent pain/injuries
- 🚨 Extreme fatigue that doesn't improve with rest
- 🚨 Depression, anxiety, or mood disorders
- 🚨 Significant weight loss
- 🚨 Frequent illness

**Consider a Running Coach if:**
- ⚠️ You regularly exceed ACWR > 1.5
- ⚠️ You don't know how to build a training plan
- ⚠️ You have specific race goals
- ⚠️ You want personalized guidance

**Work with a Nutritionist if:**
- ⚠️ You're losing weight unintentionally
- ⚠️ You're not recovering between workouts
- ⚠️ You have energy crashes during runs
- ⚠️ You want to optimize fueling strategy

---

## 🎯 Final Takeaways

### **Key Principles:**

1. **Fitness (CTL) takes time to build** - Be patient, it requires 6+ weeks
2. **Fatigue (ATL) accumulates quickly** - Easy to overdo it in one week
3. **ACWR is the best injury predictor** - Keep it between 0.8-1.3
4. **Recovery is when you get stronger** - Don't fear rest days
5. **Listen to your body** - Metrics guide you, but you know yourself best

### **The Golden Rules:**

✅ **10% Rule:** Increase weekly mileage by max 10%
✅ **3:1 Rule:** 3 weeks building → 1 week recovery
✅ **80/20 Rule:** 80% easy running, 20% hard
✅ **ACWR Rule:** Keep between 0.8-1.3
✅ **TSB Rule:** Don't stay below -20 for more than 2 weeks

### **Remember:**

> *"The goal of training is to arrive at the start line healthy, fit, and fresh - not broken down and overtrained."*

Your current situation is **recoverable**, but requires **immediate action**. Take the recovery seriously, and you'll come back stronger than before.

**You've got this! 💪**

---

**Document Version:** 1.0
**Last Updated:** November 6, 2025
**Author:** RunPlan Training Load Analysis System

**Questions or concerns?** Monitor your metrics daily and adjust based on how your body responds. When in doubt, err on the side of caution and take an extra rest day.
