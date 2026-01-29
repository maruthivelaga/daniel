/**
 * SOCIAL API ROUTES
 * 
 * Endpoints for social features: follow/unfollow, activity feed, leaderboards
 */

const express = require('express');
const router = express.Router();
const { User, Activity } = require('../models');
const { authenticate } = require('../middleware/auth');
const logger = require('../utils/logger');

// ============================================================================
// FOLLOW/UNFOLLOW
// ============================================================================

/**
 * POST /api/social/follow/:userId
 * Follow a user
 */
router.post('/follow/:userId', authenticate, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.userId;

    if (userId === currentUserId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot follow yourself'
      });
    }

    const [currentUser, targetUser] = await Promise.all([
      User.findById(currentUserId),
      User.findById(userId)
    ]);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if already following
    const alreadyFollowing = currentUser.social.following.some(
      f => f.user_id.toString() === userId
    );

    if (alreadyFollowing) {
      return res.status(400).json({
        success: false,
        message: 'Already following this user'
      });
    }

    // Add to following list
    currentUser.social.following.push({
      user_id: userId,
      followed_at: new Date()
    });
    currentUser.social.following_count += 1;

    // Add to target user's followers list
    targetUser.social.followers.push({
      user_id: currentUserId,
      followed_at: new Date()
    });
    targetUser.social.follower_count += 1;

    await Promise.all([currentUser.save(), targetUser.save()]);

    // Create activity
    await Activity.create({
      user_id: currentUserId,
      activity_type: 'followed_user',
      metadata: {
        followed_user_id: userId
      },
      is_public: true
    });

    logger.info(`[Social API] User ${currentUserId} followed ${userId}`);

    res.json({
      success: true,
      message: 'Successfully followed user',
      data: {
        follower_count: targetUser.social.follower_count,
        following_count: currentUser.social.following_count
      }
    });

  } catch (error) {
    logger.error('[Social API] Failed to follow user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to follow user',
      error: error.message
    });
  }
});

/**
 * DELETE /api/social/follow/:userId
 * Unfollow a user
 */
router.delete('/follow/:userId', authenticate, async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user.userId;

    const [currentUser, targetUser] = await Promise.all([
      User.findById(currentUserId),
      User.findById(userId)
    ]);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Remove from following list
    currentUser.social.following = currentUser.social.following.filter(
      f => f.user_id.toString() !== userId
    );
    currentUser.social.following_count = Math.max(0, currentUser.social.following_count - 1);

    // Remove from target user's followers list
    targetUser.social.followers = targetUser.social.followers.filter(
      f => f.user_id.toString() !== currentUserId
    );
    targetUser.social.follower_count = Math.max(0, targetUser.social.follower_count - 1);

    await Promise.all([currentUser.save(), targetUser.save()]);

    logger.info(`[Social API] User ${currentUserId} unfollowed ${userId}`);

    res.json({
      success: true,
      message: 'Successfully unfollowed user',
      data: {
        follower_count: targetUser.social.follower_count,
        following_count: currentUser.social.following_count
      }
    });

  } catch (error) {
    logger.error('[Social API] Failed to unfollow user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to unfollow user',
      error: error.message
    });
  }
});

/**
 * GET /api/social/followers/:userId
 * Get user's followers
 */
router.get('/followers/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const user = await User.findById(userId).select('social.followers').lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const followers = user.social.followers || [];
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const paginatedFollowers = followers.slice(skip, skip + parseInt(limit));

    // Get follower details
    const followerIds = paginatedFollowers.map(f => f.user_id);
    const followerDetails = await User.find({ _id: { $in: followerIds } })
      .select('username profile gamification.level gamification.title progress.total_solved social.follower_count')
      .lean();

    res.json({
      success: true,
      data: {
        followers: followerDetails,
        pagination: {
          total: followers.length,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(followers.length / parseInt(limit))
        }
      }
    });

  } catch (error) {
    logger.error('[Social API] Failed to get followers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get followers',
      error: error.message
    });
  }
});

/**
 * GET /api/social/following/:userId
 * Get users that this user is following
 */
router.get('/following/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const user = await User.findById(userId).select('social.following').lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const following = user.social.following || [];
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const paginatedFollowing = following.slice(skip, skip + parseInt(limit));

    // Get following details
    const followingIds = paginatedFollowing.map(f => f.user_id);
    const followingDetails = await User.find({ _id: { $in: followingIds } })
      .select('username profile gamification.level gamification.title progress.total_solved social.follower_count')
      .lean();

    res.json({
      success: true,
      data: {
        following: followingDetails,
        pagination: {
          total: following.length,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(following.length / parseInt(limit))
        }
      }
    });

  } catch (error) {
    logger.error('[Social API] Failed to get following:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get following',
      error: error.message
    });
  }
});

// ============================================================================
// ACTIVITY FEED
// ============================================================================

/**
 * GET /api/social/feed
 * Get personalized activity feed (from followed users)
 */
router.get('/feed', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const userId = req.user.userId;

    // Get user's following list
    const user = await User.findById(userId).select('social.following').lean();
    const followingIds = user.social.following.map(f => f.user_id);

    // Include own activities too
    followingIds.push(userId);

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get activities
    const activities = await Activity.find({
      user_id: { $in: followingIds },
      is_public: true
    })
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Get user details for activities
    const userIds = [...new Set(activities.map(a => a.user_id))];
    const users = await User.find({ _id: { $in: userIds } })
      .select('username profile gamification.title')
      .lean();

    const userMap = users.reduce((acc, user) => {
      acc[user._id.toString()] = user;
      return acc;
    }, {});

    // Enrich activities with user details
    const enrichedActivities = activities.map(activity => ({
      ...activity,
      user: userMap[activity.user_id.toString()]
    }));

    const total = await Activity.countDocuments({
      user_id: { $in: followingIds },
      is_public: true
    });

    res.json({
      success: true,
      data: {
        activities: enrichedActivities,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    logger.error('[Social API] Failed to get feed:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get activity feed',
      error: error.message
    });
  }
});

/**
 * GET /api/social/feed/global
 * Get global activity feed
 */
router.get('/feed/global', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const activities = await Activity.find({ is_public: true })
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Get user details
    const userIds = [...new Set(activities.map(a => a.user_id))];
    const users = await User.find({ _id: { $in: userIds } })
      .select('username profile gamification.title')
      .lean();

    const userMap = users.reduce((acc, user) => {
      acc[user._id.toString()] = user;
      return acc;
    }, {});

    const enrichedActivities = activities.map(activity => ({
      ...activity,
      user: userMap[activity.user_id.toString()]
    }));

    const total = await Activity.countDocuments({ is_public: true });

    res.json({
      success: true,
      data: {
        activities: enrichedActivities,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    logger.error('[Social API] Failed to get global feed:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get global feed',
      error: error.message
    });
  }
});

/**
 * GET /api/social/leaderboard/xp
 * Get XP leaderboard
 */
router.get('/leaderboard/xp', async (req, res) => {
  try {
    const { page = 1, limit = 100 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const users = await User.find()
      .select('username profile gamification.xp gamification.level gamification.title social.follower_count')
      .sort({ 'gamification.xp': -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await User.countDocuments();

    res.json({
      success: true,
      data: {
        leaderboard: users,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    logger.error('[Social API] Failed to get XP leaderboard:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get XP leaderboard',
      error: error.message
    });
  }
});

module.exports = router;
