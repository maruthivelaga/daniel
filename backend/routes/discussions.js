/**
 * DISCUSSIONS/COMMENTS ROUTES
 * 
 * Endpoints for discussions and comments on problems
 */

const express = require('express');
const router = express.Router();
const { Discussion, User } = require('../models');
const { authenticate, optionalAuth } = require('../middleware/auth');
const logger = require('../utils/logger');

// ============================================================================
// PUBLIC ENDPOINTS
// ============================================================================

/**
 * GET /api/discussions/:problemId
 * Get all discussions for a problem
 */
router.get('/:problemId', async (req, res) => {
  try {
    const { sort = 'recent' } = req.query;
    
    let sortOptions = {};
    if (sort === 'recent') {
      sortOptions = { created_at: -1 };
    } else if (sort === 'popular') {
      sortOptions = { upvotes: -1, created_at: -1 };
    }
    
    const discussions = await Discussion.find({
      problem_id: req.params.problemId
    })
      .populate('user_id', 'username email')
      .populate('replies.user_id', 'username email')
      .sort(sortOptions)
      .lean();
    
    // Add upvote counts
    const discussionsWithCounts = discussions.map(d => ({
      ...d,
      upvote_count: d.upvotes?.length || 0,
      reply_count: d.replies?.length || 0
    }));
    
    res.json({
      success: true,
      data: discussionsWithCounts
    });
    
  } catch (error) {
    logger.error('Failed to fetch discussions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch discussions'
    });
  }
});

// ============================================================================
// AUTHENTICATED ENDPOINTS
// ============================================================================

/**
 * POST /api/discussions
 * Create a new discussion
 */
router.post('/', authenticate, async (req, res) => {
  try {
    const { problem_id, title, content, type } = req.body;
    
    const discussion = new Discussion({
      problem_id,
      user_id: req.user.userId,
      title,
      content,
      type: type || 'question'
    });
    
    await discussion.save();
    await discussion.populate('user_id', 'username email');
    
    logger.info('Discussion created', {
      discussion_id: discussion._id,
      user_id: req.user.userId,
      problem_id
    });
    
    res.status(201).json({
      success: true,
      message: 'Discussion created successfully',
      data: discussion
    });
    
  } catch (error) {
    logger.error('Failed to create discussion:', error);
    res.status(400).json({
      success: false,
      message: 'Failed to create discussion',
      error: error.message
    });
  }
});

/**
 * POST /api/discussions/:id/reply
 * Add a reply to a discussion
 */
router.post('/:id/reply', authenticate, async (req, res) => {
  try {
    const { content } = req.body;
    
    const discussion = await Discussion.findById(req.params.id);
    
    if (!discussion) {
      return res.status(404).json({
        success: false,
        message: 'Discussion not found'
      });
    }
    
    discussion.replies.push({
      user_id: req.user.userId,
      content
    });
    
    await discussion.save();
    await discussion.populate('replies.user_id', 'username email');
    
    logger.info('Reply added to discussion', {
      discussion_id: discussion._id,
      user_id: req.user.userId
    });
    
    res.json({
      success: true,
      message: 'Reply added successfully',
      data: discussion
    });
    
  } catch (error) {
    logger.error('Failed to add reply:', error);
    res.status(400).json({
      success: false,
      message: 'Failed to add reply'
    });
  }
});

/**
 * POST /api/discussions/:id/upvote
 * Upvote a discussion
 */
router.post('/:id/upvote', authenticate, async (req, res) => {
  try {
    const discussion = await Discussion.findById(req.params.id);
    
    if (!discussion) {
      return res.status(404).json({
        success: false,
        message: 'Discussion not found'
      });
    }
    
    const userIdStr = req.user.userId;
    const hasUpvoted = discussion.upvotes.some(id => id.toString() === userIdStr);
    
    if (hasUpvoted) {
      // Remove upvote
      discussion.upvotes = discussion.upvotes.filter(id => id.toString() !== userIdStr);
    } else {
      // Add upvote
      discussion.upvotes.push(userIdStr);
    }
    
    await discussion.save();
    
    res.json({
      success: true,
      message: hasUpvoted ? 'Upvote removed' : 'Upvoted successfully',
      data: {
        upvote_count: discussion.upvotes.length,
        has_upvoted: !hasUpvoted
      }
    });
    
  } catch (error) {
    logger.error('Failed to upvote discussion:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upvote discussion'
    });
  }
});

/**
 * DELETE /api/discussions/:id
 * Delete a discussion (only by author or admin)
 */
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const discussion = await Discussion.findById(req.params.id);
    
    if (!discussion) {
      return res.status(404).json({
        success: false,
        message: 'Discussion not found'
      });
    }
    
    const user = await User.findById(req.user.userId);
    
    // Check if user is author or admin
    if (discussion.user_id.toString() !== req.user.userId && user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own discussions'
      });
    }
    
    await Discussion.findByIdAndDelete(req.params.id);
    
    logger.info('Discussion deleted', {
      discussion_id: req.params.id,
      user_id: req.user.userId
    });
    
    res.json({
      success: true,
      message: 'Discussion deleted successfully'
    });
    
  } catch (error) {
    logger.error('Failed to delete discussion:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete discussion'
    });
  }
});

module.exports = router;
