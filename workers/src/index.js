import { Hono } from "hono";
import { cors } from "hono/cors";
import Stripe from "stripe";
import { isTrialMode, SUBSCRIPTION_CONFIG } from "./config.js";

const app = new Hono();

// Enable CORS for all routes with proper configuration
app.use(
  "/*",
  cors({
    origin: [
      "http://localhost:5174",
      "https://runplan.run",
      "https://www.runplan.run",
    ],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allowHeaders: ["Content-Type", "Authorization"],
    exposeHeaders: ["Content-Length"],
    maxAge: 86400,
    credentials: true,
  })
);

// Add CORS headers to error responses
app.use("/*", async (c, next) => {
  await next();

  // Ensure CORS headers are present on all responses, including errors
  if (!c.res.headers.has("Access-Control-Allow-Origin")) {
    const origin = c.req.header("origin");
    const allowedOrigins = [
      "http://localhost:5174",
      "https://runplan.run",
      "https://www.runplan.run",
    ];

    if (origin && allowedOrigins.includes(origin)) {
      c.res.headers.set("Access-Control-Allow-Origin", origin);
      c.res.headers.set(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, DELETE, OPTIONS, PATCH"
      );
      c.res.headers.set(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization"
      );
      c.res.headers.set("Access-Control-Allow-Credentials", "true");
    }
  }
});

// Initialize Stripe (will use env.STRIPE_SECRET_KEY)
let stripe;

// Firestore REST API helper
async function firestoreRequest(env, method, path, body = null) {
  const url = `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents${path}`;

  const options = {
    method,
    headers: {
      "Content-Type": "application/json",
    },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Firestore error: ${error}`);
  }

  return response.json();
}

// Coach Firestore REST API helper (uses the COACH_FIREBASE_PROJECT_ID project)
async function coachFirestoreRequest(env, method, path, body = null) {
  // DEBUG: Log environment variables to diagnose issue
  console.log("=== coachFirestoreRequest DEBUG ===");
  console.log("COACH_FIREBASE_PROJECT_ID:", env.COACH_FIREBASE_PROJECT_ID);
  console.log("Available env keys:", Object.keys(env));

  const url = `https://firestore.googleapis.com/v1/projects/${env.COACH_FIREBASE_PROJECT_ID}/databases/(default)/documents${path}`;

  const options = {
    method,
    headers: {
      "Content-Type": "application/json",
    },
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);
  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Firestore error: ${error}`);
  }

  return response.json();
}

// Convert Firestore document to plain object
function firestoreToObject(doc) {
  if (!doc.fields) return null;

  const obj = {};
  for (const [key, value] of Object.entries(doc.fields)) {
    if (value.stringValue !== undefined) obj[key] = value.stringValue;
    else if (value.integerValue !== undefined)
      obj[key] = parseInt(value.integerValue);
    else if (value.doubleValue !== undefined) obj[key] = value.doubleValue;
    else if (value.booleanValue !== undefined) obj[key] = value.booleanValue;
    else if (value.timestampValue !== undefined)
      obj[key] = value.timestampValue;
    else if (value.arrayValue !== undefined) {
      obj[key] = value.arrayValue.values
        ? value.arrayValue.values.map((v) => {
            if (v.stringValue !== undefined) return v.stringValue;
            if (v.integerValue !== undefined) return parseInt(v.integerValue);
            if (v.doubleValue !== undefined) return v.doubleValue;
            return v;
          })
        : [];
    }
  }
  return obj;
}

// Convert plain object to Firestore document
function objectToFirestore(obj) {
  const fields = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === null || value === undefined) continue;

    if (typeof value === "string") {
      fields[key] = { stringValue: value };
    } else if (typeof value === "number") {
      if (Number.isInteger(value)) {
        fields[key] = { integerValue: value.toString() };
      } else {
        fields[key] = { doubleValue: value };
      }
    } else if (typeof value === "boolean") {
      fields[key] = { booleanValue: value };
    } else if (value instanceof Date) {
      fields[key] = { timestampValue: value.toISOString() };
    } else if (Array.isArray(value)) {
      fields[key] = {
        arrayValue: {
          values: value.map((v) => {
            if (typeof v === "string") return { stringValue: v };
            if (typeof v === "number")
              return Number.isInteger(v)
                ? { integerValue: v.toString() }
                : { doubleValue: v };
            return { stringValue: String(v) };
          }),
        },
      };
    }
  }
  return { fields };
}

// Send email via Resend
async function sendEmail(env, { to, subject, html }) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "RunPlan <noreply@runplan.run>",
      to,
      subject,
      html,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error("Email error:", error);
    throw new Error(`Failed to send email: ${error}`);
  }

  return response.json();
}

// Email templates
function getCoachNotificationEmail(
  coachName,
  runnerName,
  runnerEmail,
  questions,
  planData,
  earnings
) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 30px; border-radius: 10px; text-align: center; }
        .content { background: #f9fafb; padding: 30px; border-radius: 10px; margin-top: 20px; }
        .plan-details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .button { display: inline-block; background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; margin-top: 20px; }
        .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🎯 New Review Request</h1>
        </div>
        <div class="content">
          <h2>Hi ${coachName},</h2>
          <p>You have a new training plan review request!</p>
          
          <div class="plan-details">
            <h3>${planData.name}</h3>
            <p><strong>Runner:</strong> ${runnerName}</p>
            <p><strong>Email:</strong> ${runnerEmail}</p>
            <p><strong>Race:</strong> ${planData.raceDistance}</p>
            <p><strong>Race Date:</strong> ${planData.raceDate}</p>
            <p><strong>Duration:</strong> ${
              planData.weeks?.length || "N/A"
            } weeks</p>
            <p><strong>Peak Mileage:</strong> ${
              planData.peakMileage || "N/A"
            } miles/week</p>
            <p><strong>Experience Level:</strong> ${
              planData.experienceLevel
            }</p>
            ${
              questions
                ? `<p><strong>Runner's Questions:</strong><br/>${questions}</p>`
                : ""
            }
          </div>
          
          <p><strong>💰 Your Earnings:</strong> £${earnings.toFixed(2)}</p>
          
          <p>The complete training plan is attached to this email as a JSON file. You can also download it from your dashboard.</p>
          
          <a href="https://runplan.app/coach/dashboard" class="button">View in Dashboard</a>
        </div>
        <div class="footer">
          <p>RunPlan Coach Network</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function getRunnerConfirmationEmail(
  runnerName,
  coachName,
  coachBio,
  responseTime,
  price,
  planData
) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 30px; border-radius: 10px; text-align: center; }
        .content { background: #f9fafb; padding: 30px; border-radius: 10px; margin-top: 20px; }
        .success { background: #d1fae5; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0; border-radius: 8px; }
        .next-steps { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✅ Your Training Plan Review is Underway</h1>
        </div>
        <div class="content">
          <h2>Hi ${runnerName},</h2>
          
          <div class="success">
            <p><strong>Great news!</strong> Your ${
              planData.name
            } training plan has been sent to ${coachName}.</p>
          </div>
          
          <p><strong>About Your Coach:</strong></p>
          <p>${coachBio}</p>
          <p><strong>Expected Response Time:</strong> ${responseTime}</p>
          
          <div class="next-steps">
            <h3>What Happens Next:</h3>
            <ol>
              <li>${coachName} will review your complete training plan</li>
              <li>They'll provide detailed feedback on your approach</li>
              <li>You'll receive their expert recommendations via email</li>
              <li>They may include a modified version of your plan</li>
            </ol>
          </div>
          
          <p><strong>Payment Confirmed:</strong> £${price.toFixed(2)}</p>
          
          <p>You'll receive an email with ${coachName}'s detailed feedback within ${responseTime}.</p>
        </div>
        <div class="footer">
          <p>RunPlan - Expert Training Plans</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function getRunnerFeedbackEmail(
  runnerName,
  coachName,
  feedback,
  hasUpdatedPlan
) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 30px; border-radius: 10px; text-align: center; }
        .content { background: #f9fafb; padding: 30px; border-radius: 10px; margin-top: 20px; }
        .feedback { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; white-space: pre-wrap; }
        .button { display: inline-block; background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; margin-top: 20px; }
        .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>📋 Your Training Plan Review</h1>
        </div>
        <div class="content">
          <h2>Hi ${runnerName},</h2>
          <p>${coachName} has completed their review of your training plan!</p>
          
          <div class="feedback">
            <h3>Coach's Feedback:</h3>
            ${feedback}
          </div>
          
          ${
            hasUpdatedPlan
              ? "<p><strong>✨ Updated Plan Attached</strong><br/>Your coach has included a modified version of your training plan.</p>"
              : ""
          }
          
          <p>If you found this helpful, consider booking ongoing coaching with ${coachName}.</p>
        </div>
        <div class="footer">
          <p>RunPlan - Expert Training Plans</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function getCoachApprovalEmail(coachName, isTrialMode, trialEndDate) {
  if (isTrialMode) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 30px; border-radius: 10px; text-align: center; }
          .content { background: #f9fafb; padding: 30px; border-radius: 10px; margin-top: 20px; }
          .trial-box { background: #d1fae5; border: 2px solid #10b981; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .benefits { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .button { display: inline-block; background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; margin-top: 20px; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Welcome to RunPlan Coach Network!</h1>
          </div>
          <div class="content">
            <h2>Congratulations ${coachName}!</h2>
            <p>Your coach profile has been approved and is now LIVE on RunPlan.</p>
            
            <div class="trial-box">
              <h3>🎁 8-Month Free Trial Active</h3>
              <p><strong>Trial ends:</strong> ${trialEndDate}</p>
              <p>No payment required - start earning immediately!</p>
            </div>
            
            <div class="benefits">
              <h3>Your Benefits:</h3>
              <ul>
                <li>✅ Keep 90% of every review (£18 on £20 reviews)</li>
                <li>✅ No upfront costs or monthly fees during trial</li>
                <li>✅ Get paid directly via Stripe Connect</li>
                <li>✅ Set your own pricing (£15-35 per review)</li>
                <li>✅ Full access to all coach dashboard features</li>
              </ul>
              <p><em>After your trial ends, it's just £100/year to continue.</em></p>
            </div>
            
            <a href="https://runplan.app/coach/dashboard" class="button">Go to Dashboard</a>
          </div>
          <div class="footer">
            <p>RunPlan Coach Network</p>
          </div>
        </div>
      </body>
      </html>
    `;
  } else {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 30px; border-radius: 10px; text-align: center; }
          .content { background: #f9fafb; padding: 30px; border-radius: 10px; margin-top: 20px; }
          .button { display: inline-block; background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; margin-top: 20px; }
          .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Welcome to RunPlan Coach Network!</h1>
          </div>
          <div class="content">
            <h2>Congratulations ${coachName}!</h2>
            <p>Your coach profile has been approved and is now LIVE on RunPlan.</p>
            <p>Thank you for your subscription. You can now start receiving review requests!</p>
            
            <a href="https://runplan.app/coach/dashboard" class="button">Go to Dashboard</a>
          </div>
          <div class="footer">
            <p>RunPlan Coach Network</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

/**
 * Email template: 7-day pre-expiration reminder
 */
function getSubscriptionReminderEmail(coachName, expiryDate, renewalAmount) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">RunPlan</h1>
      </div>

      <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 10px 10px;">
        <h2 style="color: #333; margin-top: 0;">Your Subscription Renews Soon</h2>

        <p>Hi ${coachName},</p>

        <p>This is a friendly reminder that your RunPlan coach subscription will renew in <strong>7 days</strong>.</p>

        <div style="background: #f8f9fa; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0;">
          <p style="margin: 0;"><strong>Renewal Date:</strong> ${new Date(expiryDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          <p style="margin: 10px 0 0 0;"><strong>Amount:</strong> £${(renewalAmount / 100).toFixed(2)}</p>
        </div>

        <p>Your subscription will automatically renew using your saved payment method. You'll continue to receive review requests and earn coaching fees.</p>

        <p><strong>Need to update your payment method?</strong></p>
        <p>Visit your dashboard to manage your subscription and payment details.</p>

        <div style="text-align: center; margin: 30px 0;">
          <a href="https://runplan.run/coach/dashboard" style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: 600;">Go to Dashboard</a>
        </div>

        <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">

        <p style="color: #666; font-size: 14px;">If you have any questions about your subscription, please contact us at <a href="mailto:support@runplan.app" style="color: #667eea;">support@runplan.app</a></p>

        <p style="color: #666; font-size: 14px; margin-top: 20px;">
          Best regards,<br>
          The RunPlan Team
        </p>
      </div>

      <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>RunPlan | Scotland, United Kingdom</p>
        <p>
          <a href="https://runplan.run/privacy" style="color: #999; margin: 0 10px;">Privacy Policy</a> |
          <a href="https://runplan.run/terms" style="color: #999; margin: 0 10px;">Terms of Use</a>
        </p>
      </div>
    </body>
    </html>
  `;
}

/**
 * Email template: Subscription expired notification
 */
function getSubscriptionExpiredEmail(coachName, expiryDate) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">RunPlan</h1>
      </div>

      <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 10px 10px;">
        <h2 style="color: #333; margin-top: 0;">Your Subscription Has Expired</h2>

        <p>Hi ${coachName},</p>

        <p>Your RunPlan coach subscription expired on <strong>${new Date(expiryDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</strong>.</p>

        <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #856404;"><strong>⚠️ Important:</strong> You will no longer receive review requests or appear in the coach directory until you renew your subscription.</p>
        </div>

        <p><strong>Renew today to continue:</strong></p>
        <ul style="line-height: 1.8;">
          <li>Receiving runner review requests</li>
          <li>Earning coaching fees (90% per review)</li>
          <li>Appearing in the verified coach directory</li>
          <li>Building your coaching reputation</li>
        </ul>

        <div style="text-align: center; margin: 30px 0;">
          <a href="https://runplan.run/coach/dashboard" style="background: #f5576c; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: 600;">Renew Subscription</a>
        </div>

        <p>Annual subscription: <strong>£100</strong> (90% goes to you per review, 10% platform fee)</p>

        <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">

        <p style="color: #666; font-size: 14px;">Questions? We're here to help at <a href="mailto:support@runplan.app" style="color: #667eea;">support@runplan.app</a></p>

        <p style="color: #666; font-size: 14px; margin-top: 20px;">
          Best regards,<br>
          The RunPlan Team
        </p>
      </div>

      <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>RunPlan | Scotland, United Kingdom</p>
        <p>
          <a href="https://runplan.run/privacy" style="color: #999; margin: 0 10px;">Privacy Policy</a> |
          <a href="https://runplan.run/terms" style="color: #999; margin: 0 10px;">Terms of Use</a>
        </p>
      </div>
    </body>
    </html>
  `;
}

/**
 * Email template: Subscription renewed confirmation
 */
function getSubscriptionRenewedEmail(coachName, newExpiryDate, amountPaid) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 24px;">RunPlan</h1>
        <p style="color: white; margin: 10px 0 0 0; font-size: 16px;">✓ Subscription Renewed</p>
      </div>

      <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 10px 10px;">
        <h2 style="color: #333; margin-top: 0;">Thank You for Renewing!</h2>

        <p>Hi ${coachName},</p>

        <p>Great news! Your RunPlan coach subscription has been successfully renewed.</p>

        <div style="background: #d4edda; border-left: 4px solid #28a745; padding: 15px; margin: 20px 0;">
          <p style="margin: 0; color: #155724;"><strong>✓ Payment Confirmed</strong></p>
          <p style="margin: 10px 0 0 0; color: #155724;">Amount: £${(amountPaid / 100).toFixed(2)}</p>
        </div>

        <p><strong>Your subscription details:</strong></p>
        <ul style="line-height: 1.8;">
          <li>Subscription active until: <strong>${new Date(newExpiryDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</strong></li>
          <li>You'll continue receiving review requests</li>
          <li>Your profile remains in the coach directory</li>
          <li>£90 per review goes directly to you</li>
        </ul>

        <div style="text-align: center; margin: 30px 0;">
          <a href="https://runplan.run/coach/dashboard" style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: 600;">Go to Dashboard</a>
        </div>

        <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 30px 0;">

        <p style="color: #666; font-size: 14px;">Need help or have questions? Contact us at <a href="mailto:support@runplan.app" style="color: #667eea;">support@runplan.app</a></p>

        <p style="color: #666; font-size: 14px; margin-top: 20px;">
          Thank you for being part of RunPlan!<br>
          The RunPlan Team
        </p>
      </div>

      <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>RunPlan | Scotland, United Kingdom</p>
        <p>
          <a href="https://runplan.run/privacy" style="color: #999; margin: 0 10px;">Privacy Policy</a> |
          <a href="https://runplan.run/terms" style="color: #999; margin: 0 10px;">Terms of Use</a>
        </p>
      </div>
    </body>
    </html>
  `;
}

// Routes

// Debug endpoint to verify environment variables (REMOVE AFTER TESTING)
app.get("/api/debug/env", (c) => {
  return c.json({
    hasStripeKey: !!c.env.STRIPE_SECRET_KEY,
    stripeKeyPrefix: c.env.STRIPE_SECRET_KEY?.substring(0, 7),
    hasWebhookSecret: !!c.env.STRIPE_WEBHOOK_SECRET,
    webhookSecretPrefix: c.env.STRIPE_WEBHOOK_SECRET?.substring(0, 9),
    hasFirebase: !!c.env.FIREBASE_PROJECT_ID,
    firebaseProject: c.env.FIREBASE_PROJECT_ID,
    hasResend: !!c.env.RESEND_API_KEY,
    resendKeyPrefix: c.env.RESEND_API_KEY?.substring(0, 8),
    frontendUrl: c.env.FRONTEND_URL,
  });
});

// Health check endpoint
app.get("/api/health", (c) => {
  return c.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    firebaseProject: c.env.FIREBASE_PROJECT_ID,
    stravaEnabled: true,
    version: "2.0.0",
  });
});

// Get all active coaches
app.get("/api/coaches", async (c) => {
  try {
    const env = c.env;

    // Query active coaches with complete Stripe accounts AND active/trial subscriptions
    // This ensures coaches who are approved but haven't paid yet (subscriptionStatus: "pending")
    // won't appear in the client-facing list
    const response = await coachFirestoreRequest(env, "POST", ":runQuery", {
      structuredQuery: {
        from: [{ collectionId: "coaches" }],
        where: {
          compositeFilter: {
            op: "AND",
            filters: [
              {
                fieldFilter: {
                  field: { fieldPath: "status" },
                  op: "EQUAL",
                  value: { stringValue: "active" },
                },
              },
              {
                fieldFilter: {
                  field: { fieldPath: "stripeAccountComplete" },
                  op: "EQUAL",
                  value: { booleanValue: true },
                },
              },
              {
                compositeFilter: {
                  op: "OR",
                  filters: [
                    {
                      fieldFilter: {
                        field: { fieldPath: "subscriptionStatus" },
                        op: "EQUAL",
                        value: { stringValue: "active" },
                      },
                    },
                    {
                      fieldFilter: {
                        field: { fieldPath: "subscriptionStatus" },
                        op: "EQUAL",
                        value: { stringValue: "trial" },
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      },
    });

    const coaches = response
      .map((doc) => {
        if (!doc.document) return null;
        const data = firestoreToObject(doc.document);
        const id = doc.document.name.split("/").pop();
        return { id, ...data };
      })
      .filter(Boolean);

    console.log(
      `Found ${coaches.length} active coaches with valid subscriptions`
    );
    return c.json(coaches);
  } catch (error) {
    console.error("Get coaches error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Create payment intent for coach review
app.post("/api/create-payment-intent", async (c) => {
  try {
    const env = c.env;
    stripe = new Stripe(env.STRIPE_SECRET_KEY);

    const {
      coachId,
      coachStripeAccountId,
      price,
      runnerEmail,
      runnerName,
      questions,
      planData,
    } = await c.req.json();

    // Calculate platform fee (10%)
    const platformFee = Math.round(price * 0.1 * 100);

    // Check if this is a test account (skip Stripe Connect for test)
    const isTestAccount = coachStripeAccountId.startsWith("acct_test");

    // Create payment intent
    const paymentIntentData = {
      amount: price * 100, // Convert to cents
      currency: "gbp",
      metadata: {
        coachId,
        runnerEmail,
        runnerName,
        questions: questions || "",
        planName: planData.name,
      },
    };

    // Only add Stripe Connect transfer for real accounts
    if (!isTestAccount) {
      paymentIntentData.application_fee_amount = platformFee;
      paymentIntentData.transfer_data = {
        destination: coachStripeAccountId,
      };
    }

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentData);

    // Create review request in Firestore
    const requestId = `req_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;
    const now = new Date().toISOString();

    await coachFirestoreRequest(
      env,
      "PATCH",
      `/reviewRequests/${requestId}`,
      objectToFirestore({
        coachId,
        coachName: planData.coachName || "Coach",
        runnerEmail,
        runnerName,
        questions: questions || "",
        planData: JSON.stringify(planData),
        planSummary: {
          name: planData.name,
          distance: planData.raceDistance,
          raceDate: planData.raceDate,
          duration: planData.weeks?.length || 0,
          currentMileage: planData.currentWeeklyMileage || 0,
          targetMileage: planData.targetWeeklyMileage || 0,
          experienceLevel: planData.experienceLevel || "Intermediate",
        },
        price,
        paymentIntentId: paymentIntent.id,
        paymentStatus: "pending",
        status: "pending_payment",
        coachFeedback: "",
        updatedPlanData: "",
        createdAt: now,
        submittedAt: "",
        updatedAt: now,
      })
    );

    return c.json({
      clientSecret: paymentIntent.client_secret,
      requestId,
    });
  } catch (error) {
    console.error("Create payment intent error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Coach signup
app.post("/api/coach/signup", async (c) => {
  try {
    const env = c.env;
    const coachData = await c.req.json();

    // Create coach document in Firestore
    await coachFirestoreRequest(
      env,
      "PATCH",
      `/coaches/${coachData.uid}`,
      objectToFirestore({
        ...coachData,
        status: "pending",
        subscriptionStatus: null,
        reviewCount: 0,
        rating: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
    );

    return c.json({ success: true });
  } catch (error) {
    console.error("Coach signup error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Get coach profile
app.get("/api/coach/profile", async (c) => {
  try {
    const env = c.env;
    const uid = c.req.query("id");

    const doc = await coachFirestoreRequest(env, "GET", `/coaches/${uid}`);
    const coach = firestoreToObject(doc);

    return c.json({ ...coach, id: uid });
  } catch (error) {
    console.error("Get coach profile error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Get coach reviews
app.get("/api/coach/reviews", async (c) => {
  try {
    const env = c.env;
    const coachId = c.req.query("coachId");

    const response = await coachFirestoreRequest(env, "POST", ":runQuery", {
      structuredQuery: {
        from: [{ collectionId: "reviewRequests" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "coachId" },
            op: "EQUAL",
            value: { stringValue: coachId },
          },
        },
        orderBy: [
          { field: { fieldPath: "createdAt" }, direction: "DESCENDING" },
        ],
      },
    });

    const reviews = response
      .map((doc) => {
        if (!doc.document) return null;
        const data = firestoreToObject(doc.document);
        const id = doc.document.name.split("/").pop();
        return { id, ...data };
      })
      .filter(Boolean);

    return c.json(reviews);
  } catch (error) {
    console.error("Get coach reviews error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Create Stripe Connect account (new signup flow)
// Explicit OPTIONS handler for preflight requests
app.options("/api/coach/create-stripe-account", (c) => {
  console.log("=== OPTIONS REQUEST TO CREATE STRIPE ACCOUNT ===");
  const origin = c.req.header("origin");
  console.log("Origin:", origin);
  console.log(
    "Access-Control-Request-Method:",
    c.req.header("access-control-request-method")
  );
  console.log(
    "Access-Control-Request-Headers:",
    c.req.header("access-control-request-headers")
  );

  // Manually set CORS headers since middleware might not apply to OPTIONS
  const allowedOrigins = [
    "http://localhost:5174",
    "https://runplan.run",
    "https://www.runplan.run",
  ];

  if (origin && allowedOrigins.includes(origin)) {
    c.header("Access-Control-Allow-Origin", origin);
    c.header(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, DELETE, OPTIONS, PATCH"
    );
    c.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
    c.header("Access-Control-Allow-Credentials", "true");
    c.header("Access-Control-Max-Age", "86400");
  }

  return c.body(null, 204);
});

app.post("/api/coach/create-stripe-account", async (c) => {
  try {
    console.log("=== CREATE STRIPE ACCOUNT ENDPOINT HIT ===");
    console.log("Method:", c.req.method);
    console.log("Origin:", c.req.header("origin"));
    console.log("Content-Type:", c.req.header("content-type"));
    console.log(
      "All headers:",
      Object.fromEntries(c.req.raw.headers.entries())
    );

    const env = c.env;
    stripe = new Stripe(env.STRIPE_SECRET_KEY);

    const { coachId, email } = await c.req.json();

    // Determine the origin dynamically (dev or production)
    const origin =
      c.req.header("origin") ||
      c.req.header("referer")?.split("/").slice(0, 3).join("/") ||
      env.FRONTEND_URL ||
      "http://localhost:5174";

    console.log("Creating Stripe account with origin:", origin);

    // Create Stripe Connect Express account
    const account = await stripe.accounts.create({
      type: "express",
      email,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
    });

    // Update coach with Stripe account ID
    await coachFirestoreRequest(
      env,
      "PATCH",
      `/coaches/${coachId}?updateMask.fieldPaths=stripeAccountId`,
      objectToFirestore({
        stripeAccountId: account.id,
      })
    );

    // Create account link for onboarding with dynamic URLs
    const accountLink = await stripe.accountLinks.create({
      account: account.id,
      refresh_url: `${origin}/coach/signup`,
      return_url: `${origin}/coach/connect-success?account=${account.id}`,
      type: "account_onboarding",
    });

    return c.json({ accountLink: accountLink.url });
  } catch (error) {
    console.error("Create Stripe account error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Verify Stripe Connect account completion
app.post("/api/coach/verify-stripe-account", async (c) => {
  try {
    const env = c.env;
    stripe = new Stripe(env.STRIPE_SECRET_KEY);

    const { accountId } = await c.req.json();

    // Retrieve account from Stripe
    const account = await stripe.accounts.retrieve(accountId);

    // Check if account is fully onboarded
    const isComplete = account.charges_enabled && account.payouts_enabled;

    if (isComplete) {
      // Find coach by Stripe account ID
      const response = await coachFirestoreRequest(env, "POST", ":runQuery", {
        structuredQuery: {
          from: [{ collectionId: "coaches" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "stripeAccountId" },
              op: "EQUAL",
              value: { stringValue: accountId },
            },
          },
          limit: 1,
        },
      });

      if (response[0]?.document) {
        const coachId = response[0].document.name.split("/").pop();

        // Mark Stripe account as complete
        await coachFirestoreRequest(
          env,
          "PATCH",
          `/coaches/${coachId}?updateMask.fieldPaths=stripeAccountComplete`,
          objectToFirestore({
            stripeAccountComplete: true,
          })
        );
      }
    }

    return c.json({ success: true, complete: isComplete });
  } catch (error) {
    console.error("Verify Stripe account error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Create Stripe Connect account link (legacy)
app.post("/api/coach/connect", async (c) => {
  try {
    const env = c.env;
    stripe = new Stripe(env.STRIPE_SECRET_KEY);

    const { email, uid } = await c.req.json();

    // Determine the origin dynamically (dev or production)
    const origin =
      c.req.header("origin") ||
      c.req.header("referer")?.split("/").slice(0, 3).join("/") ||
      env.FRONTEND_URL ||
      "https://runplan.app";

    console.log("Creating Stripe connect link (legacy) with origin:", origin);

    // Create Stripe Connect account
    const account = await stripe.accounts.create({
      type: "express",
      email,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true },
      },
    });

    // Update coach with Stripe account ID
    await coachFirestoreRequest(
      env,
      "PATCH",
      `/coaches/${uid}?updateMask.fieldPaths=stripeAccountId`,
      objectToFirestore({
        stripeAccountId: account.id,
      })
    );

    // Create account link for onboarding with dynamic URLs
    const accountLink = await stripe.accountLinks.create({
      account: account.id,
      refresh_url: `${origin}/coach/signup?step=4`,
      return_url: `${origin}/coach/connect`,
      type: "account_onboarding",
    });

    return c.json({ url: accountLink.url });
  } catch (error) {
    console.error("Stripe Connect error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Submit review
app.post("/api/coach/submit-review", async (c) => {
  try {
    const env = c.env;
    const { requestId, feedback, updatedPlanData } = await c.req.json();

    // First, check if review is already completed
    const existingReviewDoc = await coachFirestoreRequest(
      env,
      "GET",
      `/reviewRequests/${requestId}`
    );
    const existingReview = firestoreToObject(existingReviewDoc);

    if (existingReview.status === "completed") {
      return c.json({ error: "This review has already been submitted" }, 400);
    }

    // Update review request
    const now = new Date().toISOString();
    await coachFirestoreRequest(
      env,
      "PATCH",
      `/reviewRequests/${requestId}?updateMask.fieldPaths=status&updateMask.fieldPaths=coachFeedback&updateMask.fieldPaths=updatedPlanData&updateMask.fieldPaths=submittedAt&updateMask.fieldPaths=updatedAt`,
      objectToFirestore({
        status: "completed",
        coachFeedback: feedback,
        updatedPlanData: updatedPlanData || "",
        submittedAt: now,
        updatedAt: now,
      })
    );

    // Get review details
    const reviewDoc = await coachFirestoreRequest(
      env,
      "GET",
      `/reviewRequests/${requestId}`
    );
    const review = firestoreToObject(reviewDoc);

    // Get coach details
    const coachDoc = await coachFirestoreRequest(
      env,
      "GET",
      `/coaches/${review.coachId}`
    );
    const coach = firestoreToObject(coachDoc);

    // Try to send email to runner with feedback (skip if Resend not configured)
    try {
      await sendEmail(env, {
        to: review.runnerEmail,
        subject: `Your ${
          review.planSummary?.name || "Training Plan"
        } Review from ${coach.name}`,
        html: getRunnerFeedbackEmail(
          review.runnerName,
          coach.name,
          feedback,
          !!updatedPlanData
        ),
      });
    } catch (emailError) {
      console.warn(
        "Email sending failed (this is OK for local dev):",
        emailError.message
      );
      // Continue anyway - email is not critical for testing
    }

    return c.json({ success: true });
  } catch (error) {
    console.error("Submit review error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Update coach profile
app.post("/api/coach/update-profile", async (c) => {
  try {
    const env = c.env;
    const { uid, updates } = await c.req.json();

    // Build update mask
    const updateMask = Object.keys(updates)
      .map((key) => `updateMask.fieldPaths=${key}`)
      .join("&");

    await coachFirestoreRequest(
      env,
      "PATCH",
      `/coaches/${uid}?${updateMask}`,
      objectToFirestore({
        ...updates,
        updatedAt: new Date().toISOString(),
      })
    );

    return c.json({ success: true });
  } catch (error) {
    console.error("Update profile error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Get pending coaches (Admin)
app.get("/api/admin/pending-coaches", async (c) => {
  try {
    const env = c.env;

    // Query pending coaches
    const response = await coachFirestoreRequest(env, "POST", ":runQuery", {
      structuredQuery: {
        from: [{ collectionId: "coaches" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "status" },
            op: "EQUAL",
            value: { stringValue: "pending" },
          },
        },
        orderBy: [
          { field: { fieldPath: "createdAt" }, direction: "DESCENDING" },
        ],
      },
    });

    const coaches = response
      .map((doc) => {
        if (!doc.document) return null;
        const data = firestoreToObject(doc.document);
        const id = doc.document.name.split("/").pop();
        return { id, ...data };
      })
      .filter(Boolean);

    return c.json(coaches);
  } catch (error) {
    console.error("Get pending coaches error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Check Stripe account status (Admin)
app.post("/api/admin/check-stripe-status", async (c) => {
  try {
    const env = c.env;
    stripe = new Stripe(env.STRIPE_SECRET_KEY);

    const { coachId } = await c.req.json();

    // Get coach from Firestore
    const coachDoc = await coachFirestoreRequest(env, "GET", `/coaches/${coachId}`);
    const coach = firestoreToObject(coachDoc);

    if (!coach?.stripeAccountId) {
      return c.json({ completed: false, error: "No Stripe account found" });
    }

    // Check Stripe account status
    const account = await stripe.accounts.retrieve(coach.stripeAccountId);

    const completed = account.charges_enabled && account.payouts_enabled;

    // Update Firestore if status changed
    if (completed && !coach.stripeAccountComplete) {
      await coachFirestoreRequest(
        env,
        "PATCH",
        `/coaches/${coachId}?updateMask.fieldPaths=stripeAccountComplete&updateMask.fieldPaths=stripeAccountStatus&updateMask.fieldPaths=updatedAt`,
        objectToFirestore({
          stripeAccountComplete: true,
          stripeAccountStatus: {
            chargesEnabled: account.charges_enabled,
            payoutsEnabled: account.payouts_enabled,
            detailsSubmitted: account.details_submitted,
          },
          updatedAt: new Date().toISOString(),
        })
      );
    }

    return c.json({
      completed,
      chargesEnabled: account.charges_enabled,
      payoutsEnabled: account.payouts_enabled,
      detailsSubmitted: account.details_submitted,
    });
  } catch (error) {
    console.error("Error checking Stripe status:", error);
    return c.json({ completed: false, error: error.message }, 500);
  }
});

// Create subscription checkout session
app.post("/api/coach/create-subscription-checkout", async (c) => {
  try {
    const env = c.env;
    stripe = new Stripe(env.STRIPE_SECRET_KEY);

    const { coachId, coachEmail, isRenewal } = await c.req.json();

    console.log("Creating checkout for coach:", coachId, coachEmail, isRenewal ? "(Renewal)" : "(Initial)");

    // CRITICAL FIX: Create customer first so we have a customer ID
    // This customer ID will be used in webhooks to find the coach
    const customer = await stripe.customers.create({
      email: coachEmail,
      metadata: {
        coachId: coachId,
        type: "coach",
      },
      description: "RunPlan Coach",
    });

    console.log("✅ Created Stripe customer:", customer.id);

    // ✅ UPDATED: Use mode: "subscription" with real Price ID for automatic renewals
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "subscription", // ✅ CHANGED from "payment" to "subscription"
      customer: customer.id,
      line_items: [
        {
          price: "price_1SNA9HB8trq7dJqKQzRiJpgO", // ✅ Real Price ID from Stripe
          quantity: 1,
        },
      ],
      success_url: `${
        c.req.header("origin") || "http://localhost:5174"
      }/coach/dashboard?payment=success`,
      cancel_url: `${
        c.req.header("origin") || "http://localhost:5174"
      }/coach/dashboard?payment=cancelled`,
      metadata: {
        coachId: coachId,
        subscriptionType: "annual",
        type: "coach_subscription",
        isRenewal: isRenewal ? "true" : "false", // Add renewal flag
      },
    });

    console.log("✅ Created checkout session:", session.id);

    return c.json({
      sessionId: session.id,
      url: session.url,
    });
  } catch (error) {
    console.error("Create subscription checkout error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Create Stripe Customer Portal session
app.post("/api/coach/create-portal-session", async (c) => {
  try {
    const env = c.env;
    stripe = new Stripe(env.STRIPE_SECRET_KEY);

    const { customerId } = await c.req.json();

    if (!customerId) {
      return c.json({ error: "Customer ID is required" }, 400);
    }

    console.log("Creating portal session for customer:", customerId);

    // Create a portal session
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${
        c.req.header("origin") || "http://localhost:5174"
      }/coach/dashboard`,
    });

    console.log("✅ Portal session created:", session.id);

    return c.json({
      url: session.url,
    });
  } catch (error) {
    console.error("Create portal session error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Admin approve coach
app.post("/api/admin/approve-coach", async (c) => {
  try {
    const env = c.env;
    const { coachId, preserveSubscription } = await c.req.json();

    // Get existing coach data first
    const coachDoc = await coachFirestoreRequest(env, "GET", `/coaches/${coachId}`);
    const coach = firestoreToObject(coachDoc);

    const now = new Date();

    // Check if coach already has paid subscription data
    const hasPaidSubscription =
      preserveSubscription &&
      coach.subscriptionStatus === "active" &&
      (coach.stripeSubscriptionId || coach.stripePaymentId);

    console.log("Approving coach:", coachId);
    console.log("Has paid subscription:", hasPaidSubscription);
    console.log("Existing subscription status:", coach.subscriptionStatus);
    console.log("Stripe payment ID:", coach.stripePaymentId);

    let updates;

    if (hasPaidSubscription) {
      // Coach already paid - ONLY update approval fields, don't touch subscription
      console.log("✅ Preserving existing subscription for coach:", coachId);
      updates = {
        status: "active",
        approvedAt: now.toISOString(),
        approvedBy: "admin",
        updatedAt: now.toISOString(),
      };
    } else if (isTrialMode()) {
      // Grant free trial
      console.log("Granting trial subscription");
      const trialEnd = new Date(now);
      trialEnd.setMonth(
        trialEnd.getMonth() + SUBSCRIPTION_CONFIG.TRIAL_DURATION_MONTHS
      );

      updates = {
        status: "active",
        approvedAt: now.toISOString(),
        approvedBy: "admin",
        updatedAt: now.toISOString(),
        subscriptionStatus: "trial",
        trialStartDate: now.toISOString(),
        trialEndDate: trialEnd.toISOString(),
        subscriptionExpiry: trialEnd.toISOString(),
      };
    } else {
      // Paid mode - mark as waiting for payment
      console.log("Setting to paid mode (awaiting payment)");
      updates = {
        status: "active",
        approvedAt: now.toISOString(),
        approvedBy: "admin",
        updatedAt: now.toISOString(),
        subscriptionStatus: "pending",
      };
    }

    // Update coach status with ONLY the fields we want to change
    const updateMask = Object.keys(updates)
      .map((key) => `updateMask.fieldPaths=${key}`)
      .join("&");
    await coachFirestoreRequest(
      env,
      "PATCH",
      `/coaches/${coachId}?${updateMask}`,
      objectToFirestore(updates)
    );

    console.log("✅ Coach approved successfully");

    // Send approval email
    const trialEndDate = updates.trialEndDate
      ? new Date(updates.trialEndDate).toLocaleDateString("en-GB", {
          year: "numeric",
          month: "long",
          day: "numeric",
        })
      : "";

    await sendEmail(env, {
      to: coach.email,
      subject: "Welcome to RunPlan Coach Network! 🎉",
      html: getCoachApprovalEmail(coach.name, isTrialMode(), trialEndDate),
    });

    return c.json({ success: true });
  } catch (error) {
    console.error("Approve coach error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Stripe webhook handler
app.post("/api/webhook", async (c) => {
  try {
    const env = c.env;
    stripe = new Stripe(env.STRIPE_SECRET_KEY);

    // CRITICAL: Use raw ArrayBuffer to preserve exact bytes for signature verification
    // DO NOT use c.req.text() or c.req.json() - these modify the body and break signatures
    const rawBody = await c.req.raw.arrayBuffer();
    const body = Buffer.from(rawBody);
    const signature = c.req.header("stripe-signature");

    console.log("🔐 Verifying webhook signature...");
    console.log("Body length:", body.length, "bytes");
    console.log("Signature present:", !!signature);
    console.log("Webhook secret configured:", !!env.STRIPE_WEBHOOK_SECRET);

    // Verify webhook signature for security
    let event;
    try {
      event = await stripe.webhooks.constructEventAsync(
        body,
        signature,
        env.STRIPE_WEBHOOK_SECRET
      );
      console.log("✅ Webhook signature verified successfully");
      console.log("📨 Event type:", event.type);
    } catch (err) {
      console.error("⚠️ Webhook signature verification failed:", err.message);
      console.error("Full error:", err);
      return c.json({ error: "Webhook signature verification failed" }, 400);
    }

    // Handle payment success
    if (event.type === "payment_intent.succeeded") {
      const paymentIntent = event.data.object;
      const metadata = paymentIntent.metadata || {};

      console.log("💰 Payment Intent Succeeded");
      console.log("Payment ID:", paymentIntent.id);
      console.log("Amount:", paymentIntent.amount, paymentIntent.currency);
      console.log("Metadata:", JSON.stringify(metadata));

      // Check if this is a subscription payment (has type=subscription in metadata)
      if (metadata.type === "subscription" && metadata.coachId) {
        console.log("🎯 Processing SUBSCRIPTION payment via payment_intent");
        console.log("Coach ID:", metadata.coachId);

        const now = new Date();
        const subscriptionEnd = new Date(now);
        subscriptionEnd.setFullYear(subscriptionEnd.getFullYear() + 1);

        try {
          // Log payment intent data for debugging
          console.log("📋 Payment Intent Data:", {
            customer: paymentIntent.customer,
            id: paymentIntent.id,
            amount: paymentIntent.amount,
          });

          await coachFirestoreRequest(
            env,
            "PATCH",
            `/coaches/${metadata.coachId}?updateMask.fieldPaths=hasPaidSubscription&updateMask.fieldPaths=subscriptionStatus&updateMask.fieldPaths=subscriptionMode&updateMask.fieldPaths=requiresPayment&updateMask.fieldPaths=subscriptionStartDate&updateMask.fieldPaths=subscriptionEndDate&updateMask.fieldPaths=subscriptionExpiry&updateMask.fieldPaths=stripeCustomerId&updateMask.fieldPaths=stripePaymentId&updateMask.fieldPaths=lastPaymentAmount&updateMask.fieldPaths=updatedAt`,
            objectToFirestore({
              hasPaidSubscription: true,
              subscriptionStatus: "active",
              subscriptionMode: "paid",
              requiresPayment: false,
              subscriptionStartDate: now.toISOString(),
              subscriptionEndDate: subscriptionEnd.toISOString(),
              subscriptionExpiry: subscriptionEnd.toISOString(),
              stripeCustomerId: paymentIntent.customer, // ✅ CRITICAL - needed for subscription webhooks
              stripePaymentId: paymentIntent.id,
              lastPaymentAmount: paymentIntent.amount,
              updatedAt: now.toISOString(),
            })
          );

          console.log(
            "✅ Subscription activated with customer ID:",
            paymentIntent.customer
          );

          // Get coach details for email
          const coachDoc = await coachFirestoreRequest(
            env,
            "GET",
            `/coaches/${metadata.coachId}`
          );
          const coach = firestoreToObject(coachDoc);

          // Send confirmation email
          try {
            await sendEmail(env, {
              to: coach.email,
              subject: "Subscription Activated - Welcome to RunPlan!",
              html: `
                <!DOCTYPE html>
                <html>
                <head>
                  <style>
                    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                    .header { background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 30px; border-radius: 10px; text-align: center; }
                    .content { background: #f9fafb; padding: 30px; border-radius: 10px; margin-top: 20px; }
                    .success-box { background: #d1fae5; border: 2px solid #10b981; padding: 20px; border-radius: 8px; margin: 20px 0; }
                    .button { display: inline-block; background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; margin-top: 20px; }
                    .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
                  </style>
                </head>
                <body>
                  <div class="container">
                    <div class="header">
                      <h1>🎉 Subscription Activated!</h1>
                    </div>
                    <div class="content">
                      <h2>Welcome ${coach.name}!</h2>
                      
                      <div class="success-box">
                        <h3>✅ Payment Confirmed</h3>
                        <p><strong>Amount:</strong> £${(
                          paymentIntent.amount / 100
                        ).toFixed(2)}</p>
                        <p><strong>Subscription Period:</strong> 1 Year</p>
                        <p><strong>Renewal Date:</strong> ${subscriptionEnd.toLocaleDateString(
                          "en-GB",
                          {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          }
                        )}</p>
                      </div>
                      
                      <p>Your RunPlan coach subscription is now active! You can start receiving review requests immediately.</p>
                      
                      <h3>Your Benefits:</h3>
                      <ul>
                        <li>✅ Keep 90% of every review</li>
                        <li>✅ Get paid directly via Stripe Connect</li>
                        <li>✅ Set your own pricing</li>
                        <li>✅ Full access to coach dashboard</li>
                      </ul>
                      
                      <a href="https://runplan.run/coach/dashboard" class="button">Go to Dashboard</a>
                    </div>
                    <div class="footer">
                      <p>RunPlan Coach Network</p>
                    </div>
                  </div>
                </body>
                </html>
              `,
            });
            console.log("✅ Confirmation email sent");
          } catch (emailError) {
            console.warn("Failed to send email:", emailError.message);
          }

          return c.json({ received: true });
        } catch (error) {
          console.error("❌ Subscription activation error:", error);
          return c.json({ received: true, error: error.message });
        }
      }

      // Otherwise, check if this is a review payment
      const response = await coachFirestoreRequest(env, "POST", ":runQuery", {
        structuredQuery: {
          from: [{ collectionId: "reviewRequests" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "paymentIntentId" },
              op: "EQUAL",
              value: { stringValue: paymentIntent.id },
            },
          },
          limit: 1,
        },
      });

      if (response[0]?.document) {
        const requestId = response[0].document.name.split("/").pop();
        const review = firestoreToObject(response[0].document);

        // Update payment status
        await coachFirestoreRequest(
          env,
          "PATCH",
          `/reviewRequests/${requestId}?updateMask.fieldPaths=paymentStatus&updateMask.fieldPaths=status`,
          objectToFirestore({
            paymentStatus: "paid",
            status: "pending_review",
          })
        );

        // Get coach details
        const coachDoc = await coachFirestoreRequest(
          env,
          "GET",
          `/coaches/${review.coachId}`
        );
        const coach = firestoreToObject(coachDoc);

        // Parse plan data
        const planData = JSON.parse(review.planData);

        // Calculate coach earnings (90%)
        const earnings = review.price * 0.9;

        // Send email to coach
        await sendEmail(env, {
          to: coach.email,
          subject: `New Review Request - ${planData.name}`,
          html: getCoachNotificationEmail(
            coach.name,
            review.runnerName,
            review.runnerEmail,
            review.questions,
            planData,
            earnings
          ),
        });

        // Send confirmation email to runner
        await sendEmail(env, {
          to: review.runnerEmail,
          subject: "Your Training Plan Review is Underway",
          html: getRunnerConfirmationEmail(
            review.runnerName,
            coach.name,
            coach.bio,
            coach.responseTime,
            review.price,
            planData
          ),
        });
      }
    }

    // Handle subscription payment success
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;

      // Check if this is a coach subscription payment
      if (session.metadata?.type === "coach_subscription") {
        const coachId = session.metadata.coachId;

        console.log("Coach subscription payment completed:", coachId);

        // Calculate subscription end date (1 year from now)
        const now = new Date();
        const subscriptionEnd = new Date(now);
        subscriptionEnd.setFullYear(subscriptionEnd.getFullYear() + 1);

        // Log session data for debugging
        console.log("📋 Checkout Session Data:", {
          customer: session.customer,
          subscription: session.subscription,
          payment_intent: session.payment_intent,
          mode: session.mode,
        });

        // Update coach document with subscription details
        await coachFirestoreRequest(
          env,
          "PATCH",
          `/coaches/${coachId}?updateMask.fieldPaths=hasPaidSubscription&updateMask.fieldPaths=subscriptionStatus&updateMask.fieldPaths=subscriptionMode&updateMask.fieldPaths=requiresPayment&updateMask.fieldPaths=subscriptionStartDate&updateMask.fieldPaths=subscriptionEndDate&updateMask.fieldPaths=subscriptionExpiry&updateMask.fieldPaths=stripeCustomerId&updateMask.fieldPaths=stripePaymentId&updateMask.fieldPaths=stripeSubscriptionId&updateMask.fieldPaths=lastPaymentAmount&updateMask.fieldPaths=updatedAt`,
          objectToFirestore({
            hasPaidSubscription: true,
            subscriptionStatus: "active",
            subscriptionMode: "paid",
            requiresPayment: false,
            subscriptionStartDate: now.toISOString(),
            subscriptionEndDate: subscriptionEnd.toISOString(),
            subscriptionExpiry: subscriptionEnd.toISOString(),
            stripeCustomerId: session.customer, // ✅ CRITICAL - needed for subscription webhooks
            stripePaymentId: session.payment_intent,
            stripeSubscriptionId:
              session.subscription || session.payment_intent, // ✅ FIXED - use subscription if available
            lastPaymentAmount: 10000, // £100 in pence
            updatedAt: now.toISOString(),
          })
        );

        console.log(
          "✅ Coach subscription activated with customer ID:",
          session.customer
        );

        // Get coach details for confirmation email
        const coachDoc = await coachFirestoreRequest(
          env,
          "GET",
          `/coaches/${coachId}`
        );
        const coach = firestoreToObject(coachDoc);

        // Send confirmation email
        try {
          await sendEmail(env, {
            to: coach.email,
            subject: "Subscription Activated - Welcome to RunPlan!",
            html: `
              <!DOCTYPE html>
              <html>
              <head>
                <style>
                  body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                  .container { max-width: 600px; margin: 0 auto; padding: 20px; }
                  .header { background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 30px; border-radius: 10px; text-align: center; }
                  .content { background: #f9fafb; padding: 30px; border-radius: 10px; margin-top: 20px; }
                  .success-box { background: #d1fae5; border: 2px solid #10b981; padding: 20px; border-radius: 8px; margin: 20px 0; }
                  .button { display: inline-block; background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; margin-top: 20px; }
                  .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
                </style>
              </head>
              <body>
                <div class="container">
                  <div class="header">
                    <h1>🎉 Subscription Activated!</h1>
                  </div>
                  <div class="content">
                    <h2>Welcome ${coach.name}!</h2>
                    
                    <div class="success-box">
                      <h3>✅ Payment Confirmed</h3>
                      <p><strong>Amount:</strong> £100.00</p>
                      <p><strong>Subscription Period:</strong> 1 Year</p>
                      <p><strong>Renewal Date:</strong> ${subscriptionEnd.toLocaleDateString(
                        "en-GB",
                        {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        }
                      )}</p>
                    </div>
                    
                    <p>Your RunPlan coach subscription is now active! You can start receiving review requests and earning money immediately.</p>
                    
                    <h3>Your Benefits:</h3>
                    <ul>
                      <li>✅ Keep 90% of every review (£18 on £20 reviews)</li>
                      <li>✅ Get paid directly via Stripe Connect</li>
                      <li>✅ Set your own pricing (£15-35 per review)</li>
                      <li>✅ Full access to coach dashboard</li>
                    </ul>
                    
                    <a href="https://runplan.app/coach/dashboard" class="button">Go to Dashboard</a>
                  </div>
                  <div class="footer">
                    <p>RunPlan Coach Network</p>
                  </div>
                </div>
              </body>
              </html>
            `,
          });
        } catch (emailError) {
          console.warn(
            "Failed to send confirmation email:",
            emailError.message
          );
        }
      }
    }

    // Handle Stripe Connect account updates
    if (event.type === "account.updated") {
      const account = event.data.object;

      console.log("Account updated:", account.id);
      console.log("Charges enabled:", account.charges_enabled);
      console.log("Payouts enabled:", account.payouts_enabled);
      console.log("Details submitted:", account.details_submitted);

      // Find coach by Stripe account ID
      const response = await coachFirestoreRequest(env, "POST", ":runQuery", {
        structuredQuery: {
          from: [{ collectionId: "coaches" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "stripeAccountId" },
              op: "EQUAL",
              value: { stringValue: account.id },
            },
          },
          limit: 1,
        },
      });

      if (response[0]?.document) {
        const coachId = response[0].document.name.split("/").pop();
        const isComplete = account.charges_enabled && account.payouts_enabled;

        console.log("Updating coach:", coachId, "Complete:", isComplete);

        // Update Stripe account status
        await coachFirestoreRequest(
          env,
          "PATCH",
          `/coaches/${coachId}?updateMask.fieldPaths=stripeAccountComplete&updateMask.fieldPaths=stripeAccountStatus&updateMask.fieldPaths=updatedAt`,
          objectToFirestore({
            stripeAccountComplete: isComplete,
            stripeAccountStatus: {
              chargesEnabled: account.charges_enabled,
              payoutsEnabled: account.payouts_enabled,
              detailsSubmitted: account.details_submitted,
            },
            updatedAt: new Date().toISOString(),
          })
        );

        console.log("✅ Coach Stripe status updated");
      } else {
        console.log("⚠️ No coach found with Stripe account:", account.id);
      }
    }

    // Handle new subscription creation
    if (event.type === "customer.subscription.created") {
      console.log("🔔 Webhook: customer.subscription.created");

      const subscription = event.data.object;
      const customerId = subscription.customer;
      const subscriptionId = subscription.id;
      const currentPeriodEnd = new Date(subscription.current_period_end * 1000);

      console.log(`📅 New subscription created: ${subscriptionId}`);
      console.log(`📅 Current period ends: ${currentPeriodEnd.toISOString()}`);

      // Find coach by Stripe customer ID
      const coachQuery = await coachFirestoreRequest(env, "POST", ":runQuery", {
        structuredQuery: {
          from: [{ collectionId: "coaches" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "stripeCustomerId" },
              op: "EQUAL",
              value: { stringValue: customerId },
            },
          },
          limit: 1,
        },
      });

      if (!coachQuery.length || !coachQuery[0].document) {
        console.error("❌ Coach not found for customer:", customerId);
        return c.json({ error: "Coach not found" }, 404);
      }

      const coachDoc = coachQuery[0].document;
      const coachId = coachDoc.name.split("/").pop();
      const coachData = firestoreToObject(coachDoc.fields);

      console.log(`✅ Activating subscription for coach: ${coachData.email}`);

      // Update coach document with subscription details
      await coachFirestoreRequest(
        env,
        "PATCH",
        `/coaches/${coachId}?updateMask.fieldPaths=stripeSubscriptionId&updateMask.fieldPaths=subscriptionStatus&updateMask.fieldPaths=hasPaidSubscription&updateMask.fieldPaths=subscriptionMode&updateMask.fieldPaths=subscriptionStartDate&updateMask.fieldPaths=subscriptionEndDate&updateMask.fieldPaths=subscriptionExpiry&updateMask.fieldPaths=lastPaymentAmount&updateMask.fieldPaths=updatedAt`,
        objectToFirestore({
          stripeSubscriptionId: subscriptionId, // ✅ Real Stripe subscription ID
          subscriptionStatus: "active",
          hasPaidSubscription: true,
          subscriptionMode: "paid",
          subscriptionStartDate: new Date().toISOString(),
          subscriptionEndDate: currentPeriodEnd.toISOString(),
          subscriptionExpiry: currentPeriodEnd.toISOString(),
          lastPaymentAmount: 10000, // £100 in pence
          updatedAt: new Date().toISOString(),
        })
      );

      console.log(`✅ Subscription activated for coach ${coachId} until ${currentPeriodEnd.toISOString()}`);

      // Send activation confirmation email
      try {
        const html = `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 30px; border-radius: 10px; text-align: center; }
              .content { background: #f9fafb; padding: 30px; border-radius: 10px; margin-top: 20px; }
              .success-box { background: #d1fae5; border: 2px solid #10b981; padding: 20px; border-radius: 8px; margin: 20px 0; }
              .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🎉 Subscription Activated!</h1>
              </div>
              <div class="content">
                <h2>Welcome ${coachData.name}!</h2>
                <div class="success-box">
                  <h3>✅ Payment Confirmed</h3>
                  <p><strong>Amount:</strong> £100.00</p>
                  <p><strong>Subscription Period:</strong> 1 Year</p>
                  <p><strong>Renewal Date:</strong> ${currentPeriodEnd.toLocaleDateString('en-GB', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}</p>
                </div>
                <p>Your RunPlan coach subscription is now active! You can start receiving review requests immediately.</p>
                <h3>Your Benefits:</h3>
                <ul>
                  <li>✅ Keep 90% of every review</li>
                  <li>✅ Get paid directly via Stripe Connect</li>
                  <li>✅ Set your own pricing</li>
                  <li>✅ Full access to coach dashboard</li>
                  <li>✅ Automatic yearly renewal</li>
                </ul>
                <a href="https://runplan.run/coach/dashboard" style="display: inline-block; background: linear-gradient(135deg, #9333ea 0%, #ec4899 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 8px; margin-top: 20px;">Go to Dashboard</a>
              </div>
              <div class="footer">
                <p>RunPlan Coach Network</p>
              </div>
            </div>
          </body>
          </html>
        `;

        await sendEmail(env, {
          to: coachData.email,
          subject: "RunPlan Subscription Activated - Welcome!",
          html,
        });

        console.log(`📧 Activation email sent to ${coachData.email}`);
      } catch (emailError) {
        console.error("❌ Failed to send activation email:", emailError);
      }
    }

    // Handle subscription expiration/deletion
    if (event.type === "customer.subscription.deleted") {
      console.log("🔔 Webhook: customer.subscription.deleted");

      const subscription = event.data.object;
      const customerId = subscription.customer;

      // Find coach by Stripe customer ID
      const coachQuery = await coachFirestoreRequest(env, "POST", ":runQuery", {
        structuredQuery: {
          from: [{ collectionId: "coaches" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "stripeCustomerId" },
              op: "EQUAL",
              value: { stringValue: customerId },
            },
          },
          limit: 1,
        },
      });

      if (!coachQuery.length || !coachQuery[0].document) {
        console.error("❌ Coach not found for customer:", customerId);
        return c.json({ error: "Coach not found" }, 404);
      }

      const coachDoc = coachQuery[0].document;
      const coachId = coachDoc.name.split("/").pop();
      const coachData = firestoreToObject(coachDoc.fields);

      console.log(`⚠️ Subscription expired for coach: ${coachData.email}`);

      // Update coach document to mark subscription as expired
      await coachFirestoreRequest(
        env,
        "PATCH",
        `/coaches/${coachId}?updateMask.fieldPaths=subscriptionStatus&updateMask.fieldPaths=hasPaidSubscription&updateMask.fieldPaths=updatedAt`,
        objectToFirestore({
          subscriptionStatus: "expired",
          hasPaidSubscription: false,
          updatedAt: new Date().toISOString(),
        })
      );

      console.log(`✅ Coach ${coachId} marked as expired`);

      // Send expiration notification email
      try {
        const html = getSubscriptionExpiredEmail(
          coachData.name,
          coachData.subscriptionExpiry
        );

        await sendEmail(env, {
          to: coachData.email,
          subject: "Your RunPlan Coach Subscription Has Expired",
          html,
        });

        console.log(`📧 Expiration email sent to ${coachData.email}`);
      } catch (emailError) {
        console.error("❌ Failed to send expiration email:", emailError);
      }
    }

    // Handle 7-day pre-renewal reminder
    if (event.type === "invoice.upcoming") {
      console.log("🔔 Webhook: invoice.upcoming (7-day renewal reminder)");

      const invoice = event.data.object;
      const customerId = invoice.customer;
      const amount = invoice.amount_due; // in pence
      const periodEnd = new Date(invoice.lines.data[0].period.end * 1000);

      // Find coach by Stripe customer ID
      const coachQuery = await coachFirestoreRequest(env, "POST", ":runQuery", {
        structuredQuery: {
          from: [{ collectionId: "coaches" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "stripeCustomerId" },
              op: "EQUAL",
              value: { stringValue: customerId },
            },
          },
          limit: 1,
        },
      });

      if (!coachQuery.length || !coachQuery[0].document) {
        console.error("❌ Coach not found for customer:", customerId);
        return c.json({ error: "Coach not found" }, 404);
      }

      const coachDoc = coachQuery[0].document;
      const coachData = firestoreToObject(coachDoc.fields);

      console.log(`📅 Sending 7-day renewal reminder to: ${coachData.email}`);

      // Send pre-expiration reminder email
      try {
        const html = getSubscriptionReminderEmail(
          coachData.name,
          periodEnd.toISOString(),
          amount
        );

        await sendEmail(env, {
          to: coachData.email,
          subject: "Your RunPlan Subscription Renews in 7 Days",
          html,
        });

        console.log(`📧 7-day reminder email sent to ${coachData.email}`);
      } catch (emailError) {
        console.error("❌ Failed to send reminder email:", emailError);
      }
    }

    // Handle subscription renewal payment success
    if (event.type === "invoice.payment_succeeded") {
      console.log("💰 Webhook: invoice.payment_succeeded");

      const invoice = event.data.object;

      // Check if this is a subscription renewal (not initial payment)
      if (invoice.billing_reason !== "subscription_cycle") {
        console.log("ℹ️ Not a subscription renewal, skipping");
        return c.json({ received: true });
      }

      const customerId = invoice.customer;
      const amountPaid = invoice.amount_paid; // in pence
      const periodEnd = new Date(invoice.lines.data[0].period.end * 1000);

      // Find coach by Stripe customer ID
      const coachQuery = await coachFirestoreRequest(env, "POST", ":runQuery", {
        structuredQuery: {
          from: [{ collectionId: "coaches" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "stripeCustomerId" },
              op: "EQUAL",
              value: { stringValue: customerId },
            },
          },
          limit: 1,
        },
      });

      if (!coachQuery.length || !coachQuery[0].document) {
        console.error("❌ Coach not found for customer:", customerId);
        return c.json({ error: "Coach not found" }, 404);
      }

      const coachDoc = coachQuery[0].document;
      const coachId = coachDoc.name.split("/").pop();
      const coachData = firestoreToObject(coachDoc.fields);

      console.log(`✅ Subscription renewed for coach: ${coachData.email}`);

      // Update coach document with new subscription dates
      await coachFirestoreRequest(
        env,
        "PATCH",
        `/coaches/${coachId}?updateMask.fieldPaths=subscriptionStatus&updateMask.fieldPaths=hasPaidSubscription&updateMask.fieldPaths=subscriptionExpiry&updateMask.fieldPaths=subscriptionEndDate&updateMask.fieldPaths=lastPaymentAmount&updateMask.fieldPaths=lastPaymentDate&updateMask.fieldPaths=updatedAt`,
        objectToFirestore({
          subscriptionStatus: "active",
          hasPaidSubscription: true,
          subscriptionExpiry: periodEnd.toISOString(),
          subscriptionEndDate: periodEnd.toISOString(),
          lastPaymentAmount: amountPaid,
          lastPaymentDate: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
      );

      console.log(
        `✅ Coach ${coachId} subscription renewed until ${periodEnd.toISOString()}`
      );

      // Send renewal confirmation email
      try {
        const html = getSubscriptionRenewedEmail(
          coachData.name,
          periodEnd.toISOString(),
          amountPaid
        );

        await sendEmail(env, {
          to: coachData.email,
          subject: "RunPlan Subscription Renewed Successfully",
          html,
        });

        console.log(`📧 Renewal confirmation email sent to ${coachData.email}`);
      } catch (emailError) {
        console.error("❌ Failed to send renewal email:", emailError);
      }
    }

    return c.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Strava routes for adaptive training
import {
  generateState,
  verifyState,
  exchangeCodeForTokens,
  encryptToken,
  StravaRateLimiter,
  fetchStravaActivities,
  fetchActivityStreams,
  getStravaConnection,
  disconnectStrava,
  firestoreMainRequest,
} from "./strava.js";

// ============================================================================
// 🚀 KV CACHING HELPERS - Reduces Firestore reads by 95%
// ============================================================================

/**
 * Get cached Strava connection or fetch from Firestore
 * Cache TTL: 5 minutes (300 seconds)
 * Reduces connection checks from ~2000/day to ~50/day per user
 */
async function getCachedStravaConnection(env, userId) {
  const cacheKey = `strava_conn_${userId}`;

  try {
    // Try to get from cache first
    const cached = await env.STRAVA_CACHE?.get(cacheKey, { type: 'json' });
    if (cached && cached.expiresAt > Date.now()) {
      console.log(`⚡ [KV Cache] Hit for connection: ${userId}`);
      return cached;
    }

    console.log(`📡 [KV Cache] Miss for connection: ${userId}, fetching from Firestore...`);
  } catch (error) {
    console.warn(`⚠️ [KV Cache] Error reading cache:`, error.message);
  }

  // Cache miss or expired - fetch from Firestore
  const connection = await getStravaConnection(userId, env);

  if (connection) {
    try {
      // Cache for 5 minutes
      await env.STRAVA_CACHE?.put(
        cacheKey,
        JSON.stringify(connection),
        { expirationTtl: 300 }
      );
      console.log(`✅ [KV Cache] Stored connection: ${userId}`);
    } catch (error) {
      console.warn(`⚠️ [KV Cache] Error storing cache:`, error.message);
    }
  }

  return connection;
}

/**
 * Invalidate connection cache (e.g., after token refresh)
 */
async function invalidateConnectionCache(env, userId) {
  const cacheKey = `strava_conn_${userId}`;
  try {
    await env.STRAVA_CACHE?.delete(cacheKey);
    console.log(`🗑️ [KV Cache] Invalidated connection: ${userId}`);
  } catch (error) {
    console.warn(`⚠️ [KV Cache] Error invalidating cache:`, error.message);
  }
}

/**
 * Cache sync results to prevent duplicate fetches
 * Cache TTL: 5 minutes
 */
async function getCachedSyncResult(env, userId, weekStart, weekEnd) {
  const cacheKey = `sync_${userId}_${weekStart}_${weekEnd}`;

  try {
    const cached = await env.STRAVA_CACHE?.get(cacheKey, { type: 'json' });
    if (cached) {
      console.log(`⚡ [KV Cache] Hit for sync: ${cacheKey}`);
      return cached;
    }
    console.log(`📡 [KV Cache] Miss for sync: ${cacheKey}`);
  } catch (error) {
    console.warn(`⚠️ [KV Cache] Error reading sync cache:`, error.message);
  }

  return null;
}

/**
 * Store sync result in cache
 */
async function cacheSyncResult(env, userId, weekStart, weekEnd, activities) {
  const cacheKey = `sync_${userId}_${weekStart}_${weekEnd}`;

  try {
    await env.STRAVA_CACHE?.put(
      cacheKey,
      JSON.stringify({ activities }),
      { expirationTtl: 300 } // 5 minutes
    );
    console.log(`✅ [KV Cache] Stored sync result: ${cacheKey} (${activities.length} activities)`);
  } catch (error) {
    console.warn(`⚠️ [KV Cache] Error storing sync cache:`, error.message);
  }
}

/**
 * Prevent duplicate in-flight requests
 * Short TTL: 30 seconds (just to prevent race conditions)
 */
async function checkInFlightRequest(env, requestKey) {
  try {
    const inFlight = await env.STRAVA_CACHE?.get(`inflight_${requestKey}`);
    return inFlight !== null;
  } catch (error) {
    console.warn(`⚠️ [KV Cache] Error checking in-flight:`, error.message);
    return false;
  }
}

async function markInFlightRequest(env, requestKey) {
  try {
    await env.STRAVA_CACHE?.put(`inflight_${requestKey}`, 'processing', {
      expirationTtl: 300 // ✨ FIX: Minimum is 60s, using 5 minutes for in-flight status
    });
  } catch (error) {
    console.warn(`⚠️ [KV Cache] Error marking in-flight:`, error.message);
  }
}

async function clearInFlightRequest(env, requestKey) {
  try {
    await env.STRAVA_CACHE?.delete(`inflight_${requestKey}`);
  } catch (error) {
    console.warn(`⚠️ [KV Cache] Error clearing in-flight:`, error.message);
  }
}

// ============================================================================
// 🎯 ACTIVITY MATCHING HELPERS - Match Strava activities to planned workouts
// ============================================================================

/**
 * Match a Strava activity to a planned workout
 * Uses date and distance tolerance (±30%) to find matching workouts
 */
async function matchActivityToWorkout(planId, date, distance, env) {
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
 * Persists changes immediately to Firestore
 */
async function updateWorkoutCompletion(planId, weekIndex, dayIndex, actualData, status, env) {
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

// ============================================================================

// 1. Initiate Strava OAuth
app.get("/api/strava/auth", async (c) => {
  try {
    const userId = c.req.query("userId");
    if (!userId) {
      return c.json({ error: "userId required" }, 400);
    }

    // Detect frontend URL from referer (where the user clicked the button)
    const referer = c.req.header("referer");
    let frontendUrl = "http://localhost:5174";

    if (referer) {
      const refererUrl = new URL(referer);
      frontendUrl = refererUrl.origin;
    }

    console.log("Frontend URL for callback:", frontendUrl);

    const state = generateState(userId, frontendUrl);

    // Determine which domain to use based on the request
    const requestUrl = new URL(c.req.url);
    const workerUrl = requestUrl.origin; // Use the same domain the request came from

    // COMPREHENSIVE DEBUG LOGGING
    console.log("====================================");
    console.log("STRAVA AUTH DEBUG - START (HARDCODED URL TEST)");
    console.log("====================================");
    console.log("Timestamp:", new Date().toISOString());
    console.log("User ID:", userId);
    console.log("Request URL:", c.req.url);
    console.log("Hardcoded Worker URL:", workerUrl);
    console.log("Request Origin Header:", c.req.header("origin"));
    console.log("Request Referer Header:", c.req.header("referer"));
    console.log("Request Host Header:", c.req.header("host"));
    console.log("Request X-Forwarded-Host:", c.req.header("x-forwarded-host"));
    console.log(
      "Request X-Forwarded-Proto:",
      c.req.header("x-forwarded-proto")
    );
    console.log("Generated State:", state);

    const fullRedirectUri = `${workerUrl}/api/strava/callback`;
    console.log("Full Redirect URI:", fullRedirectUri);
    console.log("Redirect URI Length:", fullRedirectUri.length);

    const authUrl = new URL("https://www.strava.com/oauth/authorize");
    authUrl.searchParams.set("client_id", c.env.STRAVA_CLIENT_ID);
    authUrl.searchParams.set("redirect_uri", fullRedirectUri);
    authUrl.searchParams.set("response_type", "code");
    authUrl.searchParams.set("scope", "activity:read_all");
    authUrl.searchParams.set("state", state);

    console.log("Generated Auth URL:", authUrl.toString());
    console.log("Auth URL Length:", authUrl.toString().length);
    console.log("====================================");
    console.log("STRAVA AUTH DEBUG - END");
    console.log("====================================");

    return c.redirect(authUrl.toString());
  } catch (error) {
    console.error("❌ STRAVA AUTH ERROR:", error);
    console.error("Error stack:", error.stack);
    return c.json({ error: error.message }, 500);
  }
});

// 2. Handle Strava OAuth callback
app.get("/api/strava/callback", async (c) => {
  try {
    const env = c.env;
    const code = c.req.query("code");
    const state = c.req.query("state");

    console.log("====================================");
    console.log("STRAVA CALLBACK DEBUG - START");
    console.log("====================================");
    console.log("Timestamp:", new Date().toISOString());
    console.log("Received code:", code ? "YES" : "NO");
    console.log("Received state:", state ? "YES" : "NO");

    if (!code || !state) {
      console.error("❌ Missing code or state");
      return c.json({ error: "Missing code or state" }, 400);
    }

    // Verify state and get frontend URL
    console.log("Verifying state...");
    const { userId, frontendUrl } = verifyState(state);
    console.log("✅ State verified");
    console.log("User ID:", userId);
    console.log("Frontend URL:", frontendUrl);

    // Exchange code for tokens
    console.log("Exchanging code for tokens...");
    const tokens = await exchangeCodeForTokens(code, env);
    console.log("✅ Tokens received");
    console.log("Access token length:", tokens.access_token?.length);
    console.log("Refresh token length:", tokens.refresh_token?.length);
    console.log("Athlete ID:", tokens.athlete?.id);
    console.log(
      "Athlete name:",
      tokens.athlete?.firstname,
      tokens.athlete?.lastname
    );
    console.log("Token expires in:", tokens.expires_in, "seconds");

    // Encrypt tokens
    console.log("Encrypting tokens...");
    const encryptedAccessToken = await encryptToken(tokens.access_token, env);
    const encryptedRefreshToken = await encryptToken(tokens.refresh_token, env);
    console.log("✅ Tokens encrypted");
    console.log("Encrypted access token length:", encryptedAccessToken?.length);
    console.log(
      "Encrypted refresh token length:",
      encryptedRefreshToken?.length
    );

    // Prepare connection data
    const connectionData = {
      userId,
      accessToken: encryptedAccessToken,
      refreshToken: encryptedRefreshToken,
      expiresAt: Date.now() + tokens.expires_in * 1000,
      athleteId: tokens.athlete.id,
      athleteName: `${tokens.athlete.firstname} ${tokens.athlete.lastname}`,
      athleteProfile: tokens.athlete.profile || "",
      connectedAt: new Date().toISOString(),
      lastSyncAt: new Date().toISOString(),
      syncEnabled: true,
    };

    console.log("Connection data prepared:");
    console.log(JSON.stringify(connectionData, null, 2));

    // Convert to Firestore format
    const firestoreData = objectToFirestore(connectionData);
    console.log("Firestore data format:");
    console.log(JSON.stringify(firestoreData, null, 2));

    // Store in Main Firebase (FIREBASE_MAIN_PROJECT_ID)
    console.log("Storing in Firestore...");
    console.log("Target path: /stravaConnections/" + userId);
    console.log("Target project:", env.FIREBASE_MAIN_PROJECT_ID);

    try {
      const firestoreResponse = await firestoreMainRequest(
        env,
        "PATCH",
        `/stravaConnections/${userId}`,
        firestoreData
      );
      console.log("✅ Firestore write successful");
      console.log(
        "Firestore response:",
        JSON.stringify(firestoreResponse, null, 2)
      );
    } catch (firestoreError) {
      console.error("❌ Firestore write FAILED:");
      console.error("Error message:", firestoreError.message);
      console.error("Error stack:", firestoreError.stack);
      throw firestoreError;
    }

    // Verify the write by reading back
    console.log("Verifying write by reading back...");
    try {
      const verifyResponse = await firestoreMainRequest(
        env,
        "GET",
        `/stravaConnections/${userId}`
      );
      console.log("✅ Verification read successful");
      console.log("Stored data:", JSON.stringify(verifyResponse, null, 2));
    } catch (verifyError) {
      console.error("❌ Verification read FAILED:", verifyError.message);
    }

    const redirectUrl = `${frontendUrl}/strava/callback?code=${code}&state=${state}`;
    console.log("Redirecting to frontend:", redirectUrl);
    console.log("====================================");
    console.log("STRAVA CALLBACK DEBUG - END");
    console.log("====================================");

    return c.redirect(redirectUrl);
  } catch (error) {
    console.error("====================================");
    console.error("❌ STRAVA CALLBACK ERROR");
    console.error("====================================");
    console.error("Error message:", error.message);
    console.error("Error stack:", error.stack);
    console.error("====================================");

    // Try to get frontendUrl from state, fallback to localhost
    let frontendUrl = "http://localhost:5174";
    try {
      const stateParam = c.req.query("state");
      if (stateParam) {
        const { frontendUrl: stateFrontendUrl } = verifyState(stateParam);
        frontendUrl = stateFrontendUrl || frontendUrl;
      }
    } catch (e) {
      console.warn("Could not extract frontend URL from state");
    }

    return c.redirect(
      `${frontendUrl}/strava/callback?error=${encodeURIComponent(
        error.message
      )}`
    );
  }
});

// 3. Sync Strava activities for a date range (WITH KV CACHING)
app.post("/api/strava/sync", async (c) => {
  const env = c.env;
  let requestKey = null;

  try {
    const { userId, weekStart, weekEnd, bypassCache } = await c.req.json();

    // ✅ Validation - Prevent invalid requests
    if (!userId || typeof userId !== 'string') {
      console.error("❌ [Strava Sync] Missing or invalid userId");
      return c.json({ error: "Missing or invalid userId" }, 400);
    }

    if (!weekStart || !weekEnd) {
      console.error("❌ [Strava Sync] Missing weekStart or weekEnd");
      return c.json({ error: "weekStart and weekEnd required" }, 400);
    }

    console.log(`📡 [Strava Sync] Request: ${userId} (${weekStart} to ${weekEnd})`);

    // ✅ Check cache first - Reduces Firestore reads by 95%
    // Skip cache if bypassCache flag is set (useful for testing or manual refresh)
    if (!bypassCache) {
      const cached = await getCachedSyncResult(env, userId, weekStart, weekEnd);
      if (cached) {
        console.log(`⚡ [Strava Sync] Returning cached result (${cached.activities.length} activities)`);
        return c.json(cached);
      }
    } else {
      console.log(`🔄 [Strava Sync] Cache bypassed - fetching fresh data`);
    }

    // ✅ Prevent duplicate in-flight requests
    requestKey = `${userId}_${weekStart}_${weekEnd}`;
    const isInFlight = await checkInFlightRequest(env, requestKey);
    if (isInFlight) {
      console.log(`⏳ [Strava Sync] Request already in progress, returning 202`);
      return c.json({
        message: "Sync already in progress, please retry in a moment",
        activities: []
      }, 202);
    }

    // Mark request as in-flight
    await markInFlightRequest(env, requestKey);

    try {
      // Check rate limit
      const rateLimiter = new StravaRateLimiter(env);
      await rateLimiter.checkLimit();

      // ✅ Get connection from cache (or Firestore)
      console.log(`📡 [Strava Sync] Fetching connection...`);
      const connection = await getCachedStravaConnection(env, userId);

      if (!connection) {
        throw new Error("Strava not connected");
      }

      // Fetch activities from Strava API
      console.log(`📡 [Strava Sync] Fetching activities from Strava...`);
      const activities = await fetchStravaActivities(
        connection.accessToken,
        weekStart,
        weekEnd
      );

      console.log(`✅ [Strava Sync] Fetched ${activities.length} activities`);

      // ✅ Cache the result
      await cacheSyncResult(env, userId, weekStart, weekEnd, activities);

      // Update last sync time (non-blocking)
      firestoreMainRequest(
        env,
        "PATCH",
        `/stravaConnections/${userId}?updateMask.fieldPaths=lastSyncAt`,
        objectToFirestore({
          lastSyncAt: new Date().toISOString(),
        })
      ).catch(err => console.warn("⚠️ Failed to update lastSyncAt:", err.message));

      return c.json({ activities });
    } finally {
      // Clear in-flight marker
      if (requestKey) {
        await clearInFlightRequest(env, requestKey);
      }
    }
  } catch (error) {
    console.error("❌ [Strava Sync] Error:", error);

    // Clear in-flight marker on error
    if (requestKey) {
      await clearInFlightRequest(env, requestKey);
    }

    return c.json({ error: error.message }, 500);
  }
});

// 3.5. Match a single Strava activity to a workout (for real-time sync)
app.post("/api/strava/match-activity", async (c) => {
  const env = c.env;

  try {
    const { userId, planId, activity, features } = await c.req.json();

    if (!userId || !planId || !activity || !features) {
      return c.json({ error: "Missing required fields" }, 400);
    }

    console.log(`🔍 [Match Activity] Activity ${activity.id} for plan ${planId}`);

    // Match activity to workout
    const matchResult = await matchActivityToWorkout(
      planId,
      features.localDate,
      features.distanceMiles,
      env
    );

    if (matchResult.matched) {
      // Update the workout in Firestore
      await updateWorkoutCompletion(
        planId,
        matchResult.weekIndex,
        matchResult.dayIndex,
        {
          distance: features.distanceMiles,
          duration: features.movingTimeSec,
          avgHR: features.avgHr,
          maxHR: features.maxHr,
          elevationGain: features.elevationGainMeters,
          pace: features.averagePacePerMile,
          stravaActivityId: activity.id,
          syncedAt: new Date().toISOString(),
          matchQuality: matchResult.matchQuality
        },
        'completed',
        env
      );

      console.log(`✅ [Match Activity] Activity ${activity.id} matched and updated`);

      return c.json({
        matched: true,
        weekNumber: matchResult.weekNumber,
        workoutId: matchResult.workoutId,
        matchQuality: matchResult.matchQuality
      });
    } else {
      console.log(`⚠️ [Match Activity] Activity ${activity.id} not matched: ${matchResult.reason}`);

      return c.json({
        matched: false,
        reason: matchResult.reason
      });
    }
  } catch (error) {
    console.error("❌ [Match Activity] Error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// 4. Disconnect Strava
app.post("/api/strava/disconnect", async (c) => {
  try {
    const env = c.env;
    const { userId } = await c.req.json();

    if (!userId) {
      return c.json({ error: "userId required" }, 400);
    }

    await disconnectStrava(userId, env);

    return c.json({ success: true });
  } catch (error) {
    console.error("Strava disconnect error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// 5. Check Strava connection status (WITH KV CACHING)
app.get("/api/strava/status", async (c) => {
  try {
    const env = c.env;
    const userId = c.req.query("userId");

    if (!userId) {
      return c.json({ error: "userId required" }, 400);
    }

    console.log(`📡 [Strava Status] Checking connection for: ${userId}`);

    try {
      // ✅ Use cached connection (reduces Firestore reads)
      const connection = await getCachedStravaConnection(env, userId);

      if (!connection) {
        console.log(`🚫 [Strava Status] No connection found for: ${userId}`);
        return c.json({ connected: false });
      }

      console.log(`✅ [Strava Status] Connected: ${userId} (athlete: ${connection.athleteId})`);

      return c.json({
        connected: true,
        athleteId: connection.athleteId,
        lastSync: connection.lastSyncAt,
      });
    } catch (error) {
      console.log(`🚫 [Strava Status] Connection check failed: ${error.message}`);
      return c.json({ connected: false });
    }
  } catch (error) {
    console.error("❌ [Strava Status] Error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// 6. Fetch heart rate streams for an activity (WITH FIRESTORE CACHING)
app.get("/api/strava/activity/:activityId/streams", async (c) => {
  try {
    const env = c.env;
    const activityId = c.req.param("activityId");
    const userId = c.req.query("userId");

    if (!userId) {
      return c.json({ error: "userId required" }, 400);
    }

    if (!activityId) {
      return c.json({ error: "activityId required" }, 400);
    }

    console.log(`📡 [Strava Streams] Fetching streams for activity: ${activityId} (user: ${userId})`);

    // ✅ Check Firestore cache first (streams don't change once uploaded)
    const cacheKey = `${userId}_${activityId}`;
    try {
      const cached = await firestoreMainRequest(
        env,
        "GET",
        `/activityStreams/${cacheKey}`
      );

      if (cached && cached.fields) {
        const cachedData = firestoreToObject(cached);
        console.log(`⚡ [Strava Streams] Returning cached stream (${cachedData.hrDataLength} data points)`);

        // Parse JSON strings back to arrays
        return c.json({
          heartrate: {
            data: JSON.parse(cachedData.hrData),
            series_type: "time",
            original_size: cachedData.hrDataLength,
            resolution: "high"
          },
          time: {
            data: JSON.parse(cachedData.timeData),
            series_type: "time"
          },
          cached: true
        });
      }
    } catch (cacheError) {
      // Cache miss is not an error - continue to fetch from Strava
      console.log(`📦 [Strava Streams] Cache miss for activity ${activityId}`);
    }

    // ✅ Fetch from Strava if not cached
    const connection = await getStravaConnection(userId, env);
    const streams = await fetchActivityStreams(connection.accessToken, activityId);

    if (!streams) {
      console.log(`🚫 [Strava Streams] No stream data for activity ${activityId}`);
      return c.json({ error: "No heart rate data available for this activity" }, 404);
    }

    // ✅ Cache in Firestore for future requests (30-day TTL via Firestore TTL)
    try {
      const cacheData = {
        hrData: JSON.stringify(streams.heartrate.data),
        timeData: JSON.stringify(streams.time.data),
        hrDataLength: streams.heartrate.data.length,
        fetchedAt: new Date().toISOString(),
      };

      await firestoreMainRequest(
        env,
        "PATCH",
        `/activityStreams/${cacheKey}`,
        objectToFirestore(cacheData)
      );

      console.log(`💾 [Strava Streams] Cached stream data (${streams.heartrate.data.length} points)`);
    } catch (cacheError) {
      // Cache write failure is not critical - log and continue
      console.warn(`⚠️ [Strava Streams] Failed to cache: ${cacheError.message}`);
    }

    return c.json({
      ...streams,
      cached: false
    });

  } catch (error) {
    console.error("❌ [Strava Streams] Error:", error);

    // Handle rate limiting gracefully
    if (error.message.includes("Rate Limit")) {
      return c.json({
        error: "Strava API rate limit exceeded. Please try again later.",
        retryAfter: 900 // 15 minutes in seconds
      }, 429);
    }

    return c.json({ error: error.message }, 500);
  }
});

// ═══════════════════════════════════════════════════════════════════════
// ADAPTIVE RECOMMENDATIONS API
// ═══════════════════════════════════════════════════════════════════════

/**
 * GET /api/recommendations/daily
 *
 * Get daily workout recommendation based on training load and recovery
 *
 * Query params:
 * - userId: User ID
 * - date: Target date (YYYY-MM-DD)
 * - planId: Training plan ID
 * - maxHR: (optional) User's maximum heart rate
 *
 * Returns: DailyRecommendation object
 */
app.get("/api/recommendations/daily", async (c) => {
  try {
    const env = c.env;
    const userId = c.req.query("userId");
    const date = c.req.query("date");
    const planId = c.req.query("planId");
    const maxHR = c.req.query("maxHR");

    console.log(`🤖 [Daily Recommendation] Request for userId=${userId}, date=${date}, planId=${planId}`);

    if (!userId || !date || !planId) {
      return c.json({ error: "userId, date, and planId are required" }, 400);
    }

    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      return c.json({ error: "Invalid date format. Use YYYY-MM-DD" }, 400);
    }

    // Fetch recent Strava activities (last 30 days)
    console.log(`  📊 Fetching recent activities for user ${userId}...`);
    const activities = await fetchRecentStravaActivities(env, userId, 30);
    console.log(`  ✅ Found ${activities.length} recent activities`);

    // Calculate training load using TRIMP and EWMA
    const trainingLoad = await calculateTrainingLoadMetrics(activities, maxHR ? parseInt(maxHR) : undefined);
    console.log(`  📈 Training Load - ATL: ${trainingLoad.acute.toFixed(1)}, CTL: ${trainingLoad.chronic.toFixed(1)}, TSB: ${trainingLoad.tsb.toFixed(1)}`);

    // Generate daily recommendation
    const recommendation = await generateDailyRecommendation(
      userId,
      date,
      planId,
      activities,
      trainingLoad,
      maxHR ? parseInt(maxHR) : undefined,
      env
    );

    console.log(`  ✅ Recommendation generated: ${recommendation.sessionType} ${recommendation.targetMiles.toFixed(2)}mi`);

    return c.json({
      success: true,
      recommendation,
      trainingLoad,
    });
  } catch (error) {
    console.error("❌ [Daily Recommendation] Error:", error);
    return c.json({ error: error.message }, 500);
  }
});

/**
 * POST /api/recommendations/:id/accept
 *
 * Accept a daily recommendation and apply it to training plan
 *
 * Body:
 * - userId: User ID
 * - planId: Training plan ID
 * - recommendation: Full recommendation object
 *
 * Returns: Updated plan status
 */
app.post("/api/recommendations/:id/accept", async (c) => {
  try {
    const env = c.env;
    const recommendationId = c.req.param("id");
    const { userId, planId, recommendation } = await c.req.json();

    console.log(`✅ [Accept Recommendation] ${recommendationId} for user ${userId}, plan ${planId}`);

    if (!userId || !planId || !recommendation) {
      return c.json({ error: "userId, planId, and recommendation are required" }, 400);
    }

    // Update recommendation status in Firestore
    const recDocPath = `/recommendations/${recommendationId}`;

    try {
      // Store the accepted recommendation
      const recData = {
        ...recommendation,
        acceptedAt: { timestampValue: new Date().toISOString() },
        status: { stringValue: "accepted" },
      };

      await firestoreMainRequest(
        env,
        "PATCH",
        recDocPath,
        {
          fields: objectToFirestore(recData),
        }
      );

      console.log(`  💾 Recommendation ${recommendationId} marked as accepted`);

      // TODO: Apply recommendation to training plan
      // This would update the specific day's workout in the plan
      // For now, we just track the acceptance

      return c.json({
        success: true,
        message: "Recommendation accepted successfully",
        recommendationId,
      });
    } catch (error) {
      // If document doesn't exist, create it
      if (error.message.includes("NOT_FOUND")) {
        const recData = {
          ...recommendation,
          acceptedAt: new Date().toISOString(),
          status: "accepted",
        };

        await firestoreMainRequest(
          env,
          "PATCH",
          recDocPath,
          {
            fields: objectToFirestore(recData),
          }
        );

        console.log(`  💾 Recommendation ${recommendationId} created and accepted`);

        return c.json({
          success: true,
          message: "Recommendation accepted successfully",
          recommendationId,
        });
      }

      throw error;
    }
  } catch (error) {
    console.error("❌ [Accept Recommendation] Error:", error);
    return c.json({ error: error.message }, 500);
  }
});

/**
 * Helper: Fetch recent Strava activities for a user
 */
async function fetchRecentStravaActivities(env, userId, days = 30) {
  try {
    // Get Strava connection from cache
    const connection = await getCachedStravaConnection(env, userId);

    if (!connection) {
      console.log(`  ⚠️ No Strava connection for user ${userId}`);
      return [];
    }

    // Calculate date range
    const after = Math.floor(Date.now() / 1000) - (days * 24 * 60 * 60);

    // Fetch activities from Strava API
    const response = await fetch(
      `https://www.strava.com/api/v3/athlete/activities?after=${after}&per_page=100`,
      {
        headers: {
          Authorization: `Bearer ${connection.accessToken}`,
        },
      }
    );

    if (!response.ok) {
      console.log(`  ⚠️ Strava API error: ${response.status}`);
      return [];
    }

    const activities = await response.json();
    return activities.filter(a => a.type === "Run"); // Only running activities
  } catch (error) {
    console.error(`  ❌ Error fetching activities: ${error.message}`);
    return [];
  }
}

/**
 * Helper: Calculate training load metrics (ATL, CTL, TSB)
 */
async function calculateTrainingLoadMetrics(activities, userMaxHR = 185) {
  if (activities.length === 0) {
    return {
      acute: 0,
      chronic: 0,
      tsb: 0,
      ratio: 0,
      trend: "stable",
      lastUpdated: new Date().toISOString(),
    };
  }

  // Calculate TRIMP for each activity
  const activitySummaries = activities.map(activity => {
    const durationMin = activity.moving_time / 60;
    const avgHR = activity.average_heartrate || 140; // Default if no HR
    const restingHR = 60;
    const hrReserve = userMaxHR - restingHR;
    const intensityFactor = hrReserve > 0 ? (avgHR - restingHR) / hrReserve : 0.5;

    // TRIMP formula
    const trimp = durationMin * intensityFactor * Math.exp(1.92 * intensityFactor);

    return {
      date: activity.start_date.split('T')[0],
      trimp: Math.round(trimp * 10) / 10,
    };
  });

  // Calculate ATL (7-day EWMA)
  const atl = calculateEWMA(activitySummaries, 7);

  // Calculate CTL (28-day EWMA)
  const ctl = calculateEWMA(activitySummaries, 28);

  // Calculate TSB
  const tsb = ctl - atl;

  // Calculate ratio
  const ratio = ctl > 0 ? atl / ctl : 0;

  // Determine trend
  let trend = "stable";
  if (activitySummaries.length >= 14) {
    const sorted = [...activitySummaries].sort((a, b) =>
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    const last7Load = sorted.slice(0, 7).reduce((sum, a) => sum + a.trimp, 0);
    const prev7Load = sorted.slice(7, 14).reduce((sum, a) => sum + a.trimp, 0);
    const changePercent = prev7Load > 0 ? (last7Load - prev7Load) / prev7Load : 0;

    if (changePercent > 0.1) trend = "increasing";
    else if (changePercent < -0.1) trend = "decreasing";
  }

  return {
    acute: Math.round(atl * 10) / 10,
    chronic: Math.round(ctl * 10) / 10,
    tsb: Math.round(tsb * 10) / 10,
    ratio: Math.round(ratio * 100) / 100,
    trend,
    lastUpdated: new Date().toISOString(),
  };
}

/**
 * Helper: Calculate Exponentially Weighted Moving Average
 */
function calculateEWMA(summaries, timeConstant) {
  if (summaries.length === 0) return 0;

  const sorted = [...summaries].sort((a, b) =>
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  let ewma = 0;
  const alpha = 1 / timeConstant;

  for (const summary of sorted) {
    ewma = ewma + alpha * (summary.trimp - ewma);
  }

  return ewma;
}

/**
 * Helper: Generate daily recommendation
 *
 * NOTE: This is a simplified backend version
 * Full logic is in AdaptiveService.ts on frontend
 */
async function generateDailyRecommendation(userId, date, planId, activities, trainingLoad, userMaxHR, env) {
  const maxHR = userMaxHR || 185;

  // Assess recovery
  const recoveryScore = assessRecoveryScore(trainingLoad, activities);

  // Calculate injury risk
  const injuryRisk = assessInjuryRisk(trainingLoad, recoveryScore);

  // Determine session type based on rules
  const sessionType = determineSessionTypeBackend(trainingLoad, recoveryScore, injuryRisk, activities);

  // Calculate target distance
  const avgWeeklyMiles = calculateAverageWeeklyMileage(activities);
  const targetMiles = calculateTargetDistanceBackend(sessionType, avgWeeklyMiles, trainingLoad, recoveryScore);

  // Calculate HR zones
  const targetHRZones = calculateHRZonesBackend(sessionType, maxHR);

  // Generate reasoning
  const reasoning = generateReasoningBackend(trainingLoad, recoveryScore, sessionType);

  // Calculate confidence
  const confidence = calculateConfidenceBackend(activities, trainingLoad);

  return {
    id: `rec_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`,
    date,
    sessionType,
    targetMiles: Math.round(targetMiles * 10) / 10,
    targetHRZones,
    reasoning,
    confidence: Math.round(confidence * 100) / 100,
    risks: identifyRisksBackend(injuryRisk, sessionType, trainingLoad),
    benefits: identifyBenefitsBackend(sessionType),
    createdAt: new Date().toISOString(),
  };
}

/**
 * Helper: Assess recovery score
 */
function assessRecoveryScore(trainingLoad, activities) {
  let score = 50;

  // TSB contribution
  if (trainingLoad.tsb > 5) score += 40;
  else if (trainingLoad.tsb > 0) score += 30;
  else if (trainingLoad.tsb > -10) score += 10;
  else score -= 20;

  // Recent activity check
  const last3Days = activities.slice(0, 3);
  if (last3Days.length === 0) score += 10;

  return Math.max(0, Math.min(100, score));
}

/**
 * Helper: Assess injury risk
 */
function assessInjuryRisk(trainingLoad, recoveryScore) {
  let risk = 0;

  if (trainingLoad.tsb < -20) risk += 0.3;
  else if (trainingLoad.tsb < -10) risk += 0.15;

  if (recoveryScore < 30) risk += 0.2;
  else if (recoveryScore < 50) risk += 0.1;

  if (trainingLoad.ratio > 1.5) risk += 0.2;
  else if (trainingLoad.ratio > 1.3) risk += 0.1;

  return Math.min(1, risk);
}

/**
 * Helper: Determine session type (backend version)
 */
function determineSessionTypeBackend(trainingLoad, recoveryScore, injuryRisk, activities) {
  // High injury risk → Rest
  if (injuryRisk > 0.7) return "Rest";

  // Very fatigued → Recovery
  if (trainingLoad.tsb < -15) return "Recovery";

  // Very fresh → Tempo
  if (trainingLoad.tsb > 10) return "Tempo";

  // High load ratio → Easy
  if (trainingLoad.ratio > 1.3) return "Easy";

  // Low load + good recovery → Interval
  if (trainingLoad.ratio < 0.8 && recoveryScore > 70) return "Interval";

  // Multiple rest days → Easy
  if (activities.length > 0) {
    const lastActivity = new Date(activities[0].start_date);
    const daysSince = Math.floor((Date.now() - lastActivity.getTime()) / (1000 * 60 * 60 * 24));
    if (daysSince >= 3) return "Easy";
  }

  // Default → Easy
  return "Easy";
}

/**
 * Helper: Calculate target distance
 */
function calculateTargetDistanceBackend(sessionType, avgWeeklyMiles, trainingLoad, recoveryScore) {
  const baseDistances = {
    Rest: 0,
    Recovery: avgWeeklyMiles * 0.15,
    Easy: avgWeeklyMiles * 0.25,
    Tempo: avgWeeklyMiles * 0.20,
    Interval: avgWeeklyMiles * 0.15,
    Long: avgWeeklyMiles * 0.35,
    Custom: avgWeeklyMiles * 0.20,
  };

  let distance = baseDistances[sessionType] || 5;

  // Modifiers
  if (recoveryScore < 50) distance *= 0.85;
  if (trainingLoad.tsb > 5 && sessionType !== "Rest") distance *= 1.1;

  return distance;
}

/**
 * Helper: Calculate average weekly mileage
 */
function calculateAverageWeeklyMileage(activities) {
  if (activities.length === 0) return 20;

  const fourWeeksAgo = Date.now() - (28 * 24 * 60 * 60 * 1000);
  const recentActivities = activities.filter(a =>
    new Date(a.start_date).getTime() >= fourWeeksAgo
  );

  const totalMiles = recentActivities.reduce((sum, a) =>
    sum + a.distance * 0.000621371, 0
  );

  return totalMiles / 4;
}

/**
 * Helper: Calculate HR zones
 */
function calculateHRZonesBackend(sessionType, maxHR) {
  const zones = {
    Rest: { name: "Rest", minPct: 0, maxPct: 0 },
    Recovery: { name: "Zone 1", minPct: 0.50, maxPct: 0.60 },
    Easy: { name: "Zone 2", minPct: 0.60, maxPct: 0.70 },
    Tempo: { name: "Zone 3-4", minPct: 0.70, maxPct: 0.85 },
    Interval: { name: "Zone 4-5", minPct: 0.85, maxPct: 0.95 },
    Long: { name: "Zone 2", minPct: 0.60, maxPct: 0.70 },
    Custom: { name: "Zone 2-3", minPct: 0.60, maxPct: 0.75 },
  };

  const zone = zones[sessionType];

  return {
    primary: zone.name,
    range: [Math.round(maxHR * zone.minPct), Math.round(maxHR * zone.maxPct)],
    percentage: [zone.minPct, zone.maxPct],
  };
}

/**
 * Helper: Generate reasoning
 */
function generateReasoningBackend(trainingLoad, recoveryScore, sessionType) {
  const reasons = [];

  if (trainingLoad.tsb < -10) {
    reasons.push(`Your training load is high (TSB: ${trainingLoad.tsb.toFixed(1)})`);
  } else if (trainingLoad.tsb > 5) {
    reasons.push(`You're well-rested (TSB: ${trainingLoad.tsb.toFixed(1)})`);
  } else {
    reasons.push(`Your training load is balanced (TSB: ${trainingLoad.tsb.toFixed(1)})`);
  }

  if (recoveryScore < 50) {
    reasons.push(`recovery is needed (score: ${recoveryScore}/100)`);
  } else if (recoveryScore > 70) {
    reasons.push(`you're well-recovered (score: ${recoveryScore}/100)`);
  }

  const sessionReasons = {
    Rest: "Complete rest will help you recover and prevent overtraining.",
    Recovery: "A short, easy run will promote active recovery.",
    Easy: "Easy running builds aerobic base without adding stress.",
    Tempo: "Tempo work will improve your lactate threshold.",
    Interval: "High-intensity intervals will boost VO2max and speed.",
    Long: "Long runs build endurance and mental toughness.",
    Custom: "This workout is tailored to your current fitness level.",
  };

  return `${reasons.join(", and ")}. ${sessionReasons[sessionType]}`;
}

/**
 * Helper: Calculate confidence
 */
function calculateConfidenceBackend(activities, trainingLoad) {
  let confidence = 0.5;

  if (activities.length >= 20) confidence += 0.2;
  else if (activities.length >= 10) confidence += 0.1;

  if (Math.abs(trainingLoad.tsb) > 3 || trainingLoad.ratio < 0.95 || trainingLoad.ratio > 1.05) {
    confidence += 0.2;
  } else {
    confidence += 0.05;
  }

  return Math.min(1, confidence);
}

/**
 * Helper: Identify risks
 */
function identifyRisksBackend(injuryRisk, sessionType, trainingLoad) {
  const risks = [];

  if (injuryRisk > 0.6) {
    risks.push("Elevated injury risk - monitor for pain or excessive fatigue");
  }

  if (trainingLoad.tsb < -15) {
    risks.push("Risk of overtraining - consider extra rest if feeling tired");
  }

  return risks;
}

/**
 * Helper: Identify benefits
 */
function identifyBenefitsBackend(sessionType) {
  const benefits = {
    Rest: ["Full muscular recovery", "Nervous system restoration", "Reduced injury risk"],
    Recovery: ["Active recovery promotes blood flow", "Maintains running fitness", "Low stress on body"],
    Easy: ["Builds aerobic base", "Improves fat oxidation", "Low injury risk", "Develops running economy"],
    Tempo: ["Improves lactate threshold", "Increases sustainable pace", "Mental toughness"],
    Interval: ["Boosts VO2max", "Improves speed", "Increases running economy"],
    Long: ["Builds endurance", "Improves fat metabolism", "Mental preparation"],
    Custom: ["Tailored to your current fitness"],
  };

  return benefits[sessionType] || [];
}

// TEMPORARY: Backfill missing stripeCustomerId for existing paid coaches
// WARNING: Remove this endpoint after running once!
app.get("/api/admin/backfill-customer-ids", async (c) => {
  try {
    const env = c.env;
    stripe = new Stripe(env.STRIPE_SECRET_KEY);

    console.log("🔧 Starting customer ID backfill...");

    // Get all coaches with paid subscriptions
    const coachesQuery = await coachFirestoreRequest(env, "POST", ":runQuery", {
      structuredQuery: {
        from: [{ collectionId: "coaches" }],
        where: {
          fieldFilter: {
            field: { fieldPath: "hasPaidSubscription" },
            op: "EQUAL",
            value: { booleanValue: true },
          },
        },
      },
    });

    const coaches = coachesQuery
      .filter((doc) => doc.document)
      .map((doc) => ({
        id: doc.document.name.split("/").pop(),
        data: firestoreToObject(doc.document.fields),
      }));

    console.log(`Found ${coaches.length} paid coaches`);

    const results = [];

    for (const coach of coaches) {
      try {
        // Skip if already has customer ID
        if (coach.data.stripeCustomerId) {
          console.log(
            `✓ ${coach.data.email} already has customer ID: ${coach.data.stripeCustomerId}`
          );
          results.push({ email: coach.data.email, status: "already_has_id" });
          continue;
        }

        console.log(`Processing ${coach.data.email}...`);

        let customerId = null;

        // Try to get customer ID from payment intent
        if (coach.data.stripePaymentId) {
          try {
            const paymentIntent = await stripe.paymentIntents.retrieve(
              coach.data.stripePaymentId
            );
            customerId = paymentIntent.customer;
            console.log(`  Found via payment intent: ${customerId}`);
          } catch (error) {
            console.log(`  Payment intent not found: ${error.message}`);
          }
        }

        // Try to get from subscription if available
        if (
          !customerId &&
          coach.data.stripeSubscriptionId &&
          coach.data.stripeSubscriptionId.startsWith("sub_")
        ) {
          try {
            const subscription = await stripe.subscriptions.retrieve(
              coach.data.stripeSubscriptionId
            );
            customerId = subscription.customer;
            console.log(`  Found via subscription: ${customerId}`);
          } catch (error) {
            console.log(`  Subscription not found: ${error.message}`);
          }
        }

        // Update if found
        if (customerId) {
          await coachFirestoreRequest(
            env,
            "PATCH",
            `/coaches/${coach.id}?updateMask.fieldPaths=stripeCustomerId`,
            objectToFirestore({
              stripeCustomerId: customerId,
            })
          );

          console.log(
            `✅ Added customer ID for ${coach.data.email}: ${customerId}`
          );
          results.push({
            email: coach.data.email,
            customerId: customerId,
            status: "success",
          });
        } else {
          console.log(
            `⚠️ Could not find customer ID for ${coach.data.email}`
          );
          results.push({
            email: coach.data.email,
            status: "not_found",
            message: "No valid payment intent or subscription found",
          });
        }
      } catch (error) {
        console.error(
          `❌ Failed to backfill ${coach.data.email}:`,
          error.message
        );
        results.push({
          email: coach.data.email,
          status: "error",
          error: error.message,
        });
      }
    }

    const summary = {
      total: coaches.length,
      already_had_id: results.filter((r) => r.status === "already_has_id")
        .length,
      backfilled: results.filter((r) => r.status === "success").length,
      not_found: results.filter((r) => r.status === "not_found").length,
      errors: results.filter((r) => r.status === "error").length,
    };

    console.log("📊 Backfill Summary:", summary);

    return c.json({
      success: true,
      summary,
      results,
    });
  } catch (error) {
    console.error("Backfill error:", error);
    return c.json({ error: error.message }, 500);
  }
});

// Export app for Cloudflare Workers
export default {
  async fetch(request, env, ctx) {
    return app.fetch(request, env, ctx);
  },
};
