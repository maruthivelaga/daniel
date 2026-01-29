/**
 * CONTESTS ROUTES
 * 
 * Endpoints for managing and viewing contests:
 * - List global (scraped) and local (admin) contests
 * - Get contest details
 * - Register for contest
 * - Get leaderboard
 */

const express = require('express');
const router = express.Router();
const { Contest, Problem } = require('../models');
const { authenticate } = require('../middleware/auth');
const logger = require('../utils/logger');
const codeforcesAPI = require('../services/codeforces-api');

// ============================================================================
// PUBLIC ENDPOINTS
// ============================================================================

/**
 * GET /api/contests
 * List all contests with filters
 * 
 * Query params:
 *   type: 'global' | 'local' | 'all' (default: all)
 *   status: 'upcoming' | 'active' | 'completed' | 'all' (default: all)
 *   page: number (default: 1)
 *   limit: number (default: 20)
 */
router.get('/', async (req, res) => {
  try {
    const {
      type = 'all',
      status = 'all',
      page = 1,
      limit = 20
    } = req.query;
    
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    // Build query
    const query = {};
    if (type !== 'all') {
      query.type = type;
    }
    if (status !== 'all') {
      query.status = status;
    }
    
    // Fetch contests
    const [contests, total] = await Promise.all([
      Contest.find(query)
        .select('-participants')  // Don't include full participant list in listing
        .sort({ start_time: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Contest.countDocuments(query)
    ]);
    
    // Add participant count
    const contestsWithCounts = contests.map(contest => ({
      ...contest,
      participant_count: contest.participants?.length || 0
    }));
    
    res.json({
      success: true,
      data: {
        contests: contestsWithCounts,
        pagination: {
          current_page: pageNum,
          total_pages: Math.ceil(total / limitNum),
          total_contests: total,
          per_page: limitNum
        }
      }
    });
    
  } catch (error) {
    logger.error('Failed to fetch contests:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch contests'
    });
  }
});

/**
 * GET /api/contests/:id
 * Get contest details
 */
router.get('/:id', async (req, res) => {
  try {
    const contest = await Contest.findOne({
      contest_id: req.params.id
    })
      .populate('problems.problem_id', 'title difficulty tags')
      .lean();
    
    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found'
      });
    }
    
    // Get problem details
    const problemIds = contest.problems.map(p => p.problem_id);
    const problems = await Problem.find({
      problem_id: { $in: problemIds }
    }).select('problem_id title difficulty tags');
    
    // Map problems to contest problems
    const problemMap = {};
    problems.forEach(p => {
      problemMap[p.problem_id] = p;
    });
    
    const contestWithProblems = {
      ...contest,
      problems: contest.problems.map(cp => ({
        ...cp,
        problem: problemMap[cp.problem_id] || null
      }))
    };
    
    res.json({
      success: true,
      data: contestWithProblems
    });
    
  } catch (error) {
    logger.error('Failed to fetch contest details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch contest details'
    });
  }
});

/**
 * GET /api/contests/:id/leaderboard
 * Get contest leaderboard
 */
router.get('/:id/leaderboard', async (req, res) => {
  try {
    const contest = await Contest.findOne({
      contest_id: req.params.id
    })
      .select('participants')
      .populate('participants.user_id', 'username email')
      .lean();
    
    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found'
      });
    }
    
    // Sort participants by rank
    const leaderboard = (contest.participants || [])
      .sort((a, b) => a.rank - b.rank)
      .map(p => ({
        rank: p.rank,
        username: p.user_id?.username || 'Unknown',
        score: p.score,
        finish_time: p.finish_time
      }));
    
    res.json({
      success: true,
      data: leaderboard
    });
    
  } catch (error) {
    logger.error('Failed to fetch leaderboard:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leaderboard'
    });
  }
});

// ============================================================================
// AUTHENTICATED ENDPOINTS
// ============================================================================

/**
 * POST /api/contests/:id/register
 * Register for a contest (authenticated)
 */
router.post('/:id/register', authenticate, async (req, res) => {
  try {
    const contest = await Contest.findOne({
      contest_id: req.params.id
    });
    
    if (!contest) {
      return res.status(404).json({
        success: false,
        message: 'Contest not found'
      });
    }
    
    // Check if contest has started
    if (contest.status !== 'upcoming') {
      return res.status(400).json({
        success: false,
        message: 'Cannot register for a contest that has already started'
      });
    }
    
    // Check if already registered
    const alreadyRegistered = contest.participants.some(
      p => p.user_id.toString() === req.user.userId
    );
    
    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: 'Already registered for this contest'
      });
    }
    
    // Register user
    contest.participants.push({
      user_id: req.user.userId,
      rank: 0,
      score: 0
    });
    
    await contest.save();
    
    logger.info('User registered for contest', {
      user_id: req.user.userId,
      contest_id: contest.contest_id
    });
    
    res.json({
      success: true,
      message: 'Successfully registered for contest'
    });
    
  } catch (error) {
    logger.error('Failed to register for contest:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to register for contest'
    });
  }
});

// ============================================================================
// EXTERNAL CONTESTS (CODEFORCES)
// ============================================================================

/**
 * GET /api/contests/external/codeforces/upcoming
 * Fetch upcoming Codeforces contests
 */
router.get('/external/codeforces/upcoming', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const contests = await codeforcesAPI.getUpcomingContests(limit);
    
    res.json({
      success: true,
      data: contests,
      count: contests.length,
      source: 'codeforces'
    });
  } catch (error) {
    logger.error('Failed to fetch Codeforces contests:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch Codeforces contests',
      error: error.message
    });
  }
});

/**
 * GET /api/contests/external/codeforces/recent
 * Fetch recent finished Codeforces contests
 */
router.get('/external/codeforces/recent', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const contests = await codeforcesAPI.getRecentContests(limit);
    
    res.json({
      success: true,
      data: contests,
      count: contests.length,
      source: 'codeforces'
    });
  } catch (error) {
    logger.error('Failed to fetch Codeforces contests:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch Codeforces contests',
      error: error.message
    });
  }
});

/**
 * GET /api/contests/external/codeforces/all
 * Fetch all Codeforces contests (combined upcoming + recent)
 */
router.get('/external/codeforces/all', async (req, res) => {
  try {
    const upcomingLimit = parseInt(req.query.upcoming) || 5;
    const recentLimit = parseInt(req.query.recent) || 5;
    
    const [upcoming, recent] = await Promise.all([
      codeforcesAPI.getUpcomingContests(upcomingLimit),
      codeforcesAPI.getRecentContests(recentLimit)
    ]);
    
    res.json({
      success: true,
      data: {
        upcoming,
        recent
      },
      source: 'codeforces'
    });
  } catch (error) {
    logger.error('Failed to fetch Codeforces contests:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch Codeforces contests',
      error: error.message
    });
  }
});

module.exports = router;
