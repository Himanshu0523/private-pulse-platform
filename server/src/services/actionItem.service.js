const Groq = require('groq-sdk');
const ActionItem = require('../models/ActionItem');

/**
 * Extracts action items from transcript snippet using Groq LLM (llama-3.1-8b-instant)
 * and saves them to MongoDB.
 * 
 * @param {string} roomId 
 * @param {string} transcriptText 
 * @param {string} assignedById 
 * @param {Array} participants - List of room participants [{ _id/id, username, displayName }]
 * @returns {Promise<Array>} List of created ActionItem documents (populated)
 */
const extractAndSaveActionItems = async (roomId, transcriptText, assignedById, participants = []) => {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      console.warn('GROQ_API_KEY is missing in environment variables. Action item extraction skipped.');
      return [];
    }

    const groq = new Groq({ apiKey });

    const participantListStr = participants.length > 0
      ? JSON.stringify(participants.map(p => ({ id: p._id || p.id, username: p.username || p.displayName })))
      : '[]';

    const prompt = `
      Analyze the following meeting transcript snippet and extract any action items, tasks, assignees, deadlines, and priorities.
      Available participants in the meeting: ${participantListStr}
      
      Return ONLY a valid JSON array matching this exact schema (no markdown formatting, no backticks, no explanatory text):
      [
        {
          "assigneeUsername": "exact username from participants list or leave empty if unassigned",
          "task": "description of the task",
          "deadline": "string deadline or Unspecified",
          "priority": "Low | Medium | High"
        }
      ]

      Transcript:
      """
      ${transcriptText}
      """
    `;

    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
    });

    const rawContent = completion.choices[0]?.message?.content?.trim() || '';
    if (!rawContent) return [];

    // Clean potential markdown code blocks if LLM includes them
    const cleanJson = rawContent.replace(/^```(?:json)?\s*|\s*```$/gi, '').trim();
    
    let extractedTasks = [];
    try {
      extractedTasks = JSON.parse(cleanJson);
    } catch (parseErr) {
      console.error('Failed to parse Groq ActionItems JSON response:', parseErr.message, cleanJson);
      return [];
    }

    if (!Array.isArray(extractedTasks)) return [];

    const savedActionItems = [];
    for (const item of extractedTasks) {
      if (!item.task) continue;

      // Find matched user or fallback to assignedById
      let targetUserId = assignedById;
      if (item.assigneeUsername && participants.length > 0) {
        const matched = participants.find(
          (p) =>
            (p.username && p.username.toLowerCase() === item.assigneeUsername.toLowerCase()) ||
            (p.displayName && p.displayName.toLowerCase() === item.assigneeUsername.toLowerCase()) ||
            p._id === item.assigneeUsername ||
            p.id === item.assigneeUsername
        );
        if (matched) {
          targetUserId = matched._id || matched.id;
        }
      }

      const actionItem = await ActionItem.create({
        roomId,
        assignedTo: targetUserId,
        assignedBy: assignedById,
        task: item.task,
        deadline: item.deadline || 'Unspecified',
        priority: ['Low', 'Medium', 'High'].includes(item.priority) ? item.priority : 'Medium',
      });

      const populated = await actionItem.populate([
        { path: 'assignedTo', select: 'displayName username avatar' },
        { path: 'assignedBy', select: 'displayName username avatar' },
      ]);

      savedActionItems.push(populated);
    }

    return savedActionItems;
  } catch (error) {
    console.error('Action Item Extraction Error:', error.message || error);
    return [];
  }
};

module.exports = {
  extractAndSaveActionItems,
};