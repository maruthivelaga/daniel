/**
 * Problems API Routes
 * GET /api/problems - List all problems
 * GET /api/problems/:id - Get problem details
 */

const express = require('express');
const router = express.Router();
const { Problem } = require('../models');
const { optionalAuth } = require('../middleware/auth');
const logger = require('../utils/logger');

/**
 * GET /api/problems
 * List all problems with filtering and pagination
 */
router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      difficulty,
      tags,
      search,
      company,
    } = req.query;
    
    // Build query
    const query = {};
    
    if (difficulty) {
      query.difficulty = difficulty.toLowerCase();
    }
    
    if (tags) {
      const tagArray = tags.split(',');
      query.tags = { $in: tagArray };
    }
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { 'metadata.tags': { $regex: search, $options: 'i' } },
      ];
    }
    
    if (company) {
      query['frequency.company_frequency.company'] = company;
    }
    
    // Execute query with pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [problems, total] = await Promise.all([
      Problem.find(query)
        .select('problem_id title difficulty tags acceptance_rate frequency')
        .sort({ 'frequency.company_frequency.0.frequency': -1 }) // Sort by top company frequency
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Problem.countDocuments(query),
    ]);
    
    res.json({
      problems,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
    
  } catch (error) {
    logger.error('Error fetching problems:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to fetch problems',
    });
  }
});

/**
 * GET /api/problems/:id
 * Get detailed problem information
 */
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;
    
    const problem = await Problem.findOne({ problem_id: id })
      .lean();
    
    if (!problem) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Problem not found',
      });
    }
    
    // Transform test_cases structure - only send visible tests to frontend
    if (problem.test_cases) {
      // test_cases is {visible: [...], hidden: [...], generation_strategy: {...}}
      problem.visible_test_cases = problem.test_cases.visible || [];
      problem.total_test_count = (problem.test_cases.visible?.length || 0) + 
                                  (problem.test_cases.hidden?.length || 0);
      delete problem.test_cases; // Don't send all test cases to frontend
    }
    
    res.json(problem);
    
  } catch (error) {
    logger.error('Error fetching problem:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to fetch problem details',
    });
  }
});

/**
 * GET /api/problems/:id/stats
 * Get problem statistics
 */
router.get('/:id/stats', async (req, res) => {
  try {
    const { id } = req.params;
    const { Submission } = require('../models');
    
    const [problem, submissionStats] = await Promise.all([
      Problem.findOne({ problem_id: id })
        .select('acceptance_rate difficulty')
        .lean(),
      
      Submission.aggregate([
        { $match: { problem_id: id } },
        {
          $group: {
            _id: '$verdict',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);
    
    if (!problem) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'Problem not found',
      });
    }
    
    // Calculate stats
    const stats = {
      difficulty: problem.difficulty,
      acceptance_rate: problem.acceptance_rate,
      submissions: {},
    };
    
    submissionStats.forEach(({ _id, count }) => {
      stats.submissions[_id] = count;
    });
    
    const totalSubmissions = Object.values(stats.submissions).reduce((a, b) => a + b, 0);
    stats.total_submissions = totalSubmissions;
    
    res.json(stats);
    
  } catch (error) {
    logger.error('Error fetching problem stats:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to fetch problem statistics',
    });
  }
});

module.exports = router;
