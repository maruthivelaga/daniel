/**
 * CODEFORCES PUBLIC API INTEGRATION
 * 
 * Codeforces provides a FREE public API to fetch:
 * - Contest list
 * - Contest standings
 * - Problem ratings
 * - User ratings
 * 
 * Official API: https://codeforces.com/apiHelp
 * 
 * This is LEGAL and encouraged by Codeforces!
 */

const axios = require('axios');
const logger = require('../utils/logger');

const CODEFORCES_API_BASE = 'https://codeforces.com/api';

// ============================================================================
// CONTEST METHODS
// ============================================================================

/**
 * Get list of all Codeforces contests
 * @param {boolean} gym - Include gym contests
 * @returns {Promise<Array>} List of contests
 */
async function getContestList(gym = false) {
  try {
    const response = await axios.get(`${CODEFORCES_API_BASE}/contest.list`, {
      params: { gym },
      timeout: 10000
    });
    
    if (response.data.status !== 'OK') {
      throw new Error(response.data.comment || 'API returned error');
    }
    
    return response.data.result;
  } catch (error) {
    logger.error('Codeforces API error (contest.list):', error.message);
    throw error;
  }
}

/**
 * Get standings for a specific contest
 * @param {number} contestId - Contest ID
 * @param {number} from - Start index (1-based)
 * @param {number} count - Number of standings to fetch
 * @returns {Promise<Object>} Contest standings
 */
async function getContestStandings(contestId, from = 1, count = 100) {
  try {
    const response = await axios.get(`${CODEFORCES_API_BASE}/contest.standings`, {
      params: {
        contestId,
        from,
        count,
        showUnofficial: false
      },
      timeout: 15000
    });
    
    if (response.data.status !== 'OK') {
      throw new Error(response.data.comment || 'API returned error');
    }
    
    return response.data.result;
  } catch (error) {
    logger.error(`Codeforces API error (contest.standings for ${contestId}):`, error.message);
    throw error;
  }
}

// ============================================================================
// PROBLEM METHODS
// ============================================================================

/**
 * Get all problems from Codeforces problemset
 * @param {Array<string>} tags - Filter by tags (e.g., ['dp', 'greedy'])
 * @returns {Promise<Object>} Problems and problem statistics
 */
async function getProblemset(tags = []) {
  try {
    const params = {};
    if (tags.length > 0) {
      params.tags = tags.join(';');
    }
    
    const response = await axios.get(`${CODEFORCES_API_BASE}/problemset.problems`, {
      params,
      timeout: 15000
    });
    
    if (response.data.status !== 'OK') {
      throw new Error(response.data.comment || 'API returned error');
    }
    
    return response.data.result;
  } catch (error) {
    logger.error('Codeforces API error (problemset.problems):', error.message);
    throw error;
  }
}

// ============================================================================
// USER METHODS
// ============================================================================

/**
 * Get user information
 * @param {Array<string>} handles - User handles
 * @returns {Promise<Array>} User information
 */
async function getUserInfo(handles) {
  try {
    const response = await axios.get(`${CODEFORCES_API_BASE}/user.info`, {
      params: {
        handles: handles.join(';')
      },
      timeout: 10000
    });
    
    if (response.data.status !== 'OK') {
      throw new Error(response.data.comment || 'API returned error');
    }
    
    return response.data.result;
  } catch (error) {
    logger.error('Codeforces API error (user.info):', error.message);
    throw error;
  }
}

/**
 * Get user rating history
 * @param {string} handle - User handle
 * @returns {Promise<Array>} Rating changes
 */
async function getUserRating(handle) {
  try {
    const response = await axios.get(`${CODEFORCES_API_BASE}/user.rating`, {
      params: { handle },
      timeout: 10000
    });
    
    if (response.data.status !== 'OK') {
      throw new Error(response.data.comment || 'API returned error');
    }
    
    return response.data.result;
  } catch (error) {
    logger.error(`Codeforces API error (user.rating for ${handle}):`, error.message);
    throw error;
  }
}

// ============================================================================
// UTILITY METHODS
// ============================================================================

/**
 * Transform Codeforces contest to our format
 * @param {Object} cfContest - Codeforces contest object
 * @returns {Object} Contest in our schema format
 */
function transformContest(cfContest) {
  // Map Codeforces phase to our status
  const statusMap = {
    'BEFORE': 'upcoming',
    'CODING': 'active',
    'PENDING_SYSTEM_TEST': 'active',
    'SYSTEM_TEST': 'active',
    'FINISHED': 'completed'
  };
  
  const startTime = new Date(cfContest.startTimeSeconds * 1000);
  const endTime = new Date((cfContest.startTimeSeconds + cfContest.durationSeconds) * 1000);
  
  return {
    contest_id: `codeforces-${cfContest.id}`,
    title: cfContest.name,
    description: `Codeforces ${cfContest.type} - ${cfContest.name}`,
    type: cfContest.type === 'CF' ? 'weekly' : 'special',
    status: statusMap[cfContest.phase] || 'upcoming',
    start_time: startTime,
    end_time: endTime,
    duration_minutes: Math.floor(cfContest.durationSeconds / 60),
    source: {
      origin: 'codeforces',
      external_id: cfContest.id.toString(),
      url: `https://codeforces.com/contest/${cfContest.id}`
    }
  };
}

/**
 * Get upcoming contests
 * @param {number} limit - Max contests to return
 * @returns {Promise<Array>} Upcoming contests
 */
async function getUpcomingContests(limit = 10) {
  try {
    const contests = await getContestList(false);
    
    const upcoming = contests
      .filter(c => c.phase === 'BEFORE')
      .sort((a, b) => a.startTimeSeconds - b.startTimeSeconds)
      .slice(0, limit)
      .map(transformContest);
    
    return upcoming;
  } catch (error) {
    logger.error('Error fetching upcoming contests:', error.message);
    return [];
  }
}

/**
 * Get recent finished contests
 * @param {number} limit - Max contests to return
 * @returns {Promise<Array>} Recent finished contests
 */
async function getRecentContests(limit = 10) {
  try {
    const contests = await getContestList(false);
    
    const recent = contests
      .filter(c => c.phase === 'FINISHED')
      .sort((a, b) => b.startTimeSeconds - a.startTimeSeconds)
      .slice(0, limit)
      .map(transformContest);
    
    return recent;
  } catch (error) {
    logger.error('Error fetching recent contests:', error.message);
    return [];
  }
}

// ============================================================================
// EXPORT
// ============================================================================

module.exports = {
  // Contest methods
  getContestList,
  getContestStandings,
  getUpcomingContests,
  getRecentContests,
  
  // Problem methods
  getProblemset,
  
  // User methods
  getUserInfo,
  getUserRating,
  
  // Utilities
  transformContest
};
