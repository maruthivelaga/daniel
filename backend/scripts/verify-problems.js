require('dotenv').config();
const mongoose = require('mongoose');
const { Problem } = require('../models');

async function verifyProblems() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/coding-platform');
    
    const count = await Problem.countDocuments();
    const sample = await Problem.find().select('problem_id title difficulty tags').limit(15);
    
    console.log('\n✅ Database Verification\n');
    console.log(`📊 Total Problems: ${count}\n`);
    console.log('📝 Sample Problems:\n');
    
    sample.forEach((p, i) => {
      const diff = p.difficulty.toUpperCase().padEnd(6);
      const tags = p.tags.slice(0, 2).join(', ');
      console.log(`  ${(i+1).toString().padStart(2)}. [${diff}] ${p.title}`);
      console.log(`      Tags: ${tags}`);
    });
    
    // Group by difficulty
    const easy = await Problem.countDocuments({ difficulty: 'easy' });
    const medium = await Problem.countDocuments({ difficulty: 'medium' });
    const hard = await Problem.countDocuments({ difficulty: 'hard' });
    
    console.log(`\n🎯 Distribution:`);
    console.log(`   Easy: ${easy} | Medium: ${medium} | Hard: ${hard}\n`);
    
    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

verifyProblems();
