/**
 * Strava Activity Processing Helpers
 *
 * These functions handle matching Strava activities to planned workouts
 * and updating the training plan in Firestore immediately upon sync.
 *
 * NOTE: These functions are designed to be copied into workers/src/index.js
 * They require firestoreMainRequest, firestoreToObject, and objectToFirestore
 * to be available in the same scope.
 */

/**
 * Match a Strava activity to a planned workout
 *
 * @param {string} planId - Training plan ID
 * @param {string} date - Activity date (YYYY-MM-DD)
 * @param {number} distance - Activity distance in miles
 * @param {object} env - Cloudflare environment
 * @returns {Promise<object>} Match result with workout details
 */
export async function matchActivityToWorkout(planId, date, distance, env) {
  try {
    console.log(`🔍 [matchActivityToWorkout] Matching activity on ${date} (${distance.toFixed(2)}mi) to plan ${planId}`);

    // Get the training plan from Firestore
    const planDoc = await firestoreMainRequest(
      env,
      'GET',
      `/runningPlans/${planId}`
    );

    if (!planDoc || planDoc.error) {
      console.error('❌ [matchActivityToWorkout] Plan not found:', planId);
      return {
        matched: false,
        reason: 'Plan not found'
      };
    }

    const plan = firestoreToObject(planDoc);

    // Find the week containing this date
    let matchedWeek = null;
    let weekIndex = -1;

    for (let i = 0; i < plan.weeks.length; i++) {
      const week = plan.weeks[i];
      const weekStart = new Date(week.startDate);
      const weekEnd = new Date(week.endDate);
      const activityDate = new Date(date);

      // Normalize to start of day for comparison
      weekStart.setHours(0, 0, 0, 0);
      weekEnd.setHours(23, 59, 59, 999);
      activityDate.setHours(12, 0, 0, 0); // Noon to avoid timezone issues

      if (activityDate >= weekStart && activityDate <= weekEnd) {
        matchedWeek = week;
        weekIndex = i;
        break;
      }
    }

    if (!matchedWeek) {
      console.log(`⚠️ [matchActivityToWorkout] No week found for date ${date}`);
      return {
        matched: false,
        reason: 'Activity date outside plan range'
      };
    }

    console.log(`📅 [matchActivityToWorkout] Found week ${matchedWeek.weekNumber}`);

    // Find the day matching the activity date
    let matchedDay = null;
    let dayIndex = -1;

    for (let i = 0; i < matchedWeek.days.length; i++) {
      const day = matchedWeek.days[i];
      if (day.date === date) {
        matchedDay = day;
        dayIndex = i;
        break;
      }
    }

    if (!matchedDay || !matchedDay.workout || matchedDay.workout.type === 'Rest') {
      console.log(`⚠️ [matchActivityToWorkout] No workout or rest day on ${date}`);
      return {
        matched: false,
        reason: 'No workout planned for this date'
      };
    }

    // Check distance tolerance (±30%)
    const plannedDistance = matchedDay.workout.distance || 0;

    if (plannedDistance === 0) {
      // Workout without distance (e.g., Custom, S&C) - match by date only
      console.log(`✅ [matchActivityToWorkout] Matched to ${matchedDay.dayName} (no distance check)`);
      return {
        matched: true,
        weekNumber: matchedWeek.weekNumber,
        weekIndex,
        dayIndex,
        workoutId: `week${matchedWeek.weekNumber}-${matchedDay.dayName}`,
        plannedDistance: 0,
        actualDistance: distance,
        matchQuality: 'good'
      };
    }

    const tolerance = plannedDistance * 0.3;
    const distanceDiff = Math.abs(distance - plannedDistance);

    if (distanceDiff <= tolerance) {
      // Determine match quality
      let matchQuality = 'partial';
      if (distanceDiff < plannedDistance * 0.1) {
        matchQuality = 'perfect';
      } else if (distanceDiff < plannedDistance * 0.2) {
        matchQuality = 'good';
      }

      console.log(`✅ [matchActivityToWorkout] Matched to ${matchedDay.dayName}: ${distance.toFixed(2)}mi vs ${plannedDistance}mi (${matchQuality})`);

      return {
        matched: true,
        weekNumber: matchedWeek.weekNumber,
        weekIndex,
        dayIndex,
        workoutId: `week${matchedWeek.weekNumber}-${matchedDay.dayName}`,
        plannedDistance,
        actualDistance: distance,
        matchQuality
      };
    }

    console.log(`⚠️ [matchActivityToWorkout] Distance mismatch: ${distance.toFixed(2)}mi vs ${plannedDistance}mi (diff: ${distanceDiff.toFixed(2)}mi, tolerance: ${tolerance.toFixed(2)}mi)`);

    return {
      matched: false,
      reason: `Distance outside tolerance (${distance.toFixed(2)}mi vs ${plannedDistance}mi ±30%)`
    };

  } catch (error) {
    console.error('❌ [matchActivityToWorkout] Error:', error);
    return {
      matched: false,
      reason: error.message
    };
  }
}

/**
 * Update a workout with actual Strava data
 *
 * @param {string} planId - Training plan ID
 * @param {number} weekIndex - Week index in plan
 * @param {number} dayIndex - Day index in week
 * @param {object} actualData - Actual workout data from Strava
 * @param {string} status - Workout status ('completed', 'missed', 'planned')
 * @param {object} env - Cloudflare environment
 * @returns {Promise<object>} Updated plan
 */
export async function updateWorkoutCompletion(planId, weekIndex, dayIndex, actualData, status, env) {
  try {
    console.log(`💾 [updateWorkoutCompletion] Updating plan ${planId}, week ${weekIndex}, day ${dayIndex}`);

    // Get the current plan
    const planDoc = await firestoreMainRequest(
      env,
      'GET',
      `/runningPlans/${planId}`
    );

    if (!planDoc || planDoc.error) {
      throw new Error('Plan not found');
    }

    const plan = firestoreToObject(planDoc);

    // Update the specific workout
    const week = plan.weeks[weekIndex];
    const day = week.days[dayIndex];
    const workout = day.workout;

    if (!workout) {
      throw new Error('No workout found');
    }

    // Store original distance if not already stored
    if (!workout.originalDistance && workout.distance) {
      workout.originalDistance = workout.distance;
    }

    // Update workout with actual data
    if (status === 'completed' && actualData) {
      workout.distance = actualData.distance;
      workout.actual = {
        stravaActivityId: actualData.stravaActivityId,
        distance: actualData.distance,
        duration: actualData.duration,
        elevationGain: actualData.elevationGain || 0,
        averageHeartrate: actualData.avgHR,
        maxHeartrate: actualData.maxHR,
        pace: actualData.pace,
        completedAt: actualData.syncedAt || new Date().toISOString(),
        matchedAutomatically: true,
        matchQuality: actualData.matchQuality || 'good'
      };

      // Update custom name to show completed status
      const baseName = workout.customName || workout.type;
      const nameWithoutSuffix = baseName
        .replace(/\s*\(Completed\)\s*$/i, '')
        .replace(/\s*\(Missed\)\s*$/i, '')
        .trim();
      workout.customName = `${nameWithoutSuffix} (Completed)`;

      console.log(`✅ [updateWorkoutCompletion] Marked as completed: ${actualData.distance.toFixed(2)}mi`);
    } else if (status === 'missed') {
      workout.distance = 0;

      const baseName = workout.customName || workout.type;
      const nameWithoutSuffix = baseName
        .replace(/\s*\(Completed\)\s*$/i, '')
        .replace(/\s*\(Missed\)\s*$/i, '')
        .trim();
      workout.customName = `${nameWithoutSuffix} (Missed)`;

      console.log(`❌ [updateWorkoutCompletion] Marked as missed`);
    }

    // Recalculate week total miles
    week.totalMiles = week.days.reduce((sum, d) => {
      if (d.workout && d.workout.type !== 'Rest') {
        return sum + (d.workout.distance || 0);
      }
      return sum;
    }, 0);

    console.log(`📊 [updateWorkoutCompletion] Week ${week.weekNumber} total: ${week.totalMiles.toFixed(2)}mi`);

    // Save back to Firestore
    const updateData = objectToFirestore(plan);
    await firestoreMainRequest(
      env,
      'PATCH',
      `/runningPlans/${planId}`,
      updateData
    );

    console.log(`✅ [updateWorkoutCompletion] Plan updated successfully`);

    return plan;
  } catch (error) {
    console.error('❌ [updateWorkoutCompletion] Error:', error);
    throw error;
  }
}

/**
 * Process and match multiple Strava activities to a training plan
 *
 * @param {string} planId - Training plan ID
 * @param {string} userId - User ID
 * @param {Array} activities - Array of Strava activities
 * @param {Array} features - Array of extracted activity features
 * @param {object} env - Cloudflare environment
 * @returns {Promise<object>} Processing results
 */
export async function processActivitiesBatch(planId, userId, activities, features, env) {
  try {
    console.log(`🔄 [processActivitiesBatch] Processing ${activities.length} activities for plan ${planId}`);

    const results = {
      total: activities.length,
      matched: 0,
      updated: 0,
      failed: 0,
      updates: []
    };

    // Process each activity
    for (let i = 0; i < activities.length; i++) {
      const activity = activities[i];
      const feature = features[i];

      try {
        // Match activity to workout
        const matchResult = await matchActivityToWorkout(
          planId,
          feature.localDate,
          feature.distanceMiles,
          env
        );

        if (matchResult.matched) {
          results.matched++;

          // Update the workout in Firestore
          await updateWorkoutCompletion(
            planId,
            matchResult.weekIndex,
            matchResult.dayIndex,
            {
              distance: feature.distanceMiles,
              duration: feature.movingTimeSec,
              avgHR: feature.avgHr,
              maxHR: feature.maxHr,
              elevationGain: feature.elevationGainMeters,
              pace: feature.averagePacePerMile,
              stravaActivityId: activity.id,
              syncedAt: new Date().toISOString(),
              matchQuality: matchResult.matchQuality
            },
            'completed',
            env
          );

          results.updated++;

          // Add to updates list
          results.updates.push({
            type: 'WORKOUT_COMPLETED',
            weekNumber: matchResult.weekNumber,
            date: feature.localDate,
            workoutId: matchResult.workoutId,
            activityId: activity.id,
            distance: feature.distanceMiles
          });

          console.log(`✅ [processActivitiesBatch] Activity ${activity.id} matched and updated`);
        } else {
          console.log(`⚠️ [processActivitiesBatch] Activity ${activity.id} not matched: ${matchResult.reason}`);
        }
      } catch (error) {
        console.error(`❌ [processActivitiesBatch] Failed to process activity ${activity.id}:`, error);
        results.failed++;
      }
    }

    console.log(`✅ [processActivitiesBatch] Complete: ${results.matched}/${results.total} matched, ${results.updated} updated, ${results.failed} failed`);

    return results;
  } catch (error) {
    console.error('❌ [processActivitiesBatch] Error:', error);
    throw error;
  }
}
