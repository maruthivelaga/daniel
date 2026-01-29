/**
 * Email Notification Service
 * 
 * Handles sending emails for various events:
 * - Welcome emails on registration
 * - Contest reminders
 * - Problem solutions unlocked
 * - Discussion replies
 */

const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

// Email configuration from environment variables
const EMAIL_CONFIG = {
  service: process.env.EMAIL_SERVICE || 'gmail',
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
};

// Create transporter
let transporter = null;

function initializeTransporter() {
  if (!EMAIL_CONFIG.auth.user || !EMAIL_CONFIG.auth.pass) {
    logger.warn('Email credentials not configured. Email notifications disabled.');
    return null;
  }

  try {
    transporter = nodemailer.createTransporter(EMAIL_CONFIG);
    logger.info('Email service initialized');
    return transporter;
  } catch (error) {
    logger.error('Failed to initialize email service:', error);
    return null;
  }
}

// Initialize on module load
initializeTransporter();

/**
 * Send email utility
 */
async function sendEmail({ to, subject, html, text }) {
  if (!transporter) {
    logger.warn('Email service not available. Skipping email:', subject);
    return { success: false, message: 'Email service not configured' };
  }

  try {
    const info = await transporter.sendMail({
      from: `"CodeMaster Platform" <${EMAIL_CONFIG.auth.user}>`,
      to,
      subject,
      text,
      html
    });

    logger.info('Email sent successfully', {
      messageId: info.messageId,
      to,
      subject
    });

    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error('Failed to send email:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Welcome email for new users
 */
async function sendWelcomeEmail(user) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #2563eb;">Welcome to CodeMaster! 🎉</h1>
      
      <p>Hi ${user.username},</p>
      
      <p>Thank you for joining CodeMaster, your ultimate platform for mastering coding interviews!</p>
      
      <h2 style="color: #1e40af;">What's Next?</h2>
      <ul>
        <li><strong>Start Practicing:</strong> Browse our extensive problem library</li>
        <li><strong>Join Contests:</strong> Compete with others in timed challenges</li>
        <li><strong>Track Progress:</strong> Monitor your improvement on the dashboard</li>
        <li><strong>Engage:</strong> Discuss solutions with the community</li>
      </ul>
      
      <div style="margin: 30px 0;">
        <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/problems" 
           style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          Start Solving Problems
        </a>
      </div>
      
      <p style="color: #64748b; font-size: 14px;">
        If you have any questions, feel free to reach out to our support team.
      </p>
      
      <p style="color: #64748b; font-size: 14px;">
        Happy Coding!<br>
        The CodeMaster Team
      </p>
    </div>
  `;

  const text = `
    Welcome to CodeMaster!
    
    Hi ${user.username},
    
    Thank you for joining CodeMaster. Start practicing problems, join contests, and track your progress.
    
    Visit: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/problems
    
    Happy Coding!
    The CodeMaster Team
  `;

  return sendEmail({
    to: user.email,
    subject: 'Welcome to CodeMaster - Start Your Coding Journey! 🚀',
    html,
    text
  });
}

/**
 * Contest reminder email
 */
async function sendContestReminder(user, contest) {
  const startTime = new Date(contest.start_time).toLocaleString();

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #2563eb;">Contest Starting Soon! ⏰</h1>
      
      <p>Hi ${user.username},</p>
      
      <p>This is a reminder that the contest <strong>"${contest.title}"</strong> is starting soon!</p>
      
      <div style="background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h2 style="margin-top: 0;">${contest.title}</h2>
        <p><strong>Start Time:</strong> ${startTime}</p>
        <p><strong>Duration:</strong> ${contest.duration_minutes} minutes</p>
        <p><strong>Problems:</strong> ${contest.problems.length}</p>
      </div>
      
      <div style="margin: 30px 0;">
        <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/contests/${contest.contest_id}" 
           style="background: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          Go to Contest
        </a>
      </div>
      
      <p style="color: #64748b; font-size: 14px;">
        Good luck and happy coding!
      </p>
    </div>
  `;

  const text = `
    Contest Starting Soon!
    
    Hi ${user.username},
    
    "${contest.title}" is starting soon!
    
    Start Time: ${startTime}
    Duration: ${contest.duration_minutes} minutes
    
    Visit: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/contests/${contest.contest_id}
    
    Good luck!
  `;

  return sendEmail({
    to: user.email,
    subject: `Contest Reminder: ${contest.title}`,
    html,
    text
  });
}

/**
 * Discussion reply notification
 */
async function sendDiscussionReplyNotification(user, discussion, reply) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #2563eb;">New Reply to Your Discussion 💬</h1>
      
      <p>Hi ${user.username},</p>
      
      <p>Someone replied to your discussion: <strong>"${discussion.title}"</strong></p>
      
      <div style="background: #f1f5f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <p style="font-style: italic;">"${reply.content}"</p>
        <p style="color: #64748b; font-size: 14px; margin-top: 10px;">
          - by ${reply.user.username}
        </p>
      </div>
      
      <div style="margin: 30px 0;">
        <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/problems/${discussion.problem_id}#discussions" 
           style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          View Discussion
        </a>
      </div>
    </div>
  `;

  const text = `
    New Reply to Your Discussion
    
    Hi ${user.username},
    
    Someone replied to "${discussion.title}":
    
    "${reply.content}"
    - by ${reply.user.username}
    
    Visit: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/problems/${discussion.problem_id}
  `;

  return sendEmail({
    to: user.email,
    subject: `New reply to: ${discussion.title}`,
    html,
    text
  });
}

/**
 * Problem solution unlocked notification
 */
async function sendSolutionUnlockedNotification(user, problem) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #16a34a;">Congratulations! Solution Unlocked 🎉</h1>
      
      <p>Hi ${user.username},</p>
      
      <p>You've successfully solved <strong>"${problem.title}"</strong>!</p>
      
      <p>The solution and editorial are now unlocked for your review.</p>
      
      <div style="margin: 30px 0;">
        <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/problems/${problem.problem_id}#solution" 
           style="background: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          View Solution
        </a>
      </div>
      
      <p>Keep up the great work!</p>
    </div>
  `;

  const text = `
    Congratulations! Solution Unlocked
    
    Hi ${user.username},
    
    You've successfully solved "${problem.title}"!
    
    The solution is now unlocked.
    
    Visit: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/problems/${problem.problem_id}
  `;

  return sendEmail({
    to: user.email,
    subject: `Solution Unlocked: ${problem.title}`,
    html,
    text
  });
}

module.exports = {
  sendWelcomeEmail,
  sendContestReminder,
  sendDiscussionReplyNotification,
  sendSolutionUnlockedNotification,
  sendEmail
};
