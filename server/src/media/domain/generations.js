/**
 * Generations Module
 * Provides helper functions for tracking independent media and participant generation counters.
 * 
 * Media generation changes when:
 * - Worker fails
 * - Router is rebuilt
 * - Media session is recovered
 * 
 * Participant generation changes when:
 * - Invalid resume
 * - Expired participant session
 * - New participant session
 * 
 * Note: The client NEVER creates or increments these values.
 * It only echoes values issued by the server.
 */

function createGeneration() {
  return 1;
}

function nextGeneration(current) {
  const parsed = parseInt(current, 10);
  if (isNaN(parsed) || parsed < 1) {
    throw new Error(`Invalid current generation value: ${current}`);
  }
  return parsed + 1;
}

function validateGeneration(current, received) {
  const currentNum = parseInt(current, 10);
  const receivedNum = parseInt(received, 10);
  if (isNaN(currentNum) || isNaN(receivedNum)) {
    return false;
  }
  return currentNum === receivedNum;
}

function isStaleGeneration(current, received) {
  const currentNum = parseInt(current, 10);
  const receivedNum = parseInt(received, 10);
  if (isNaN(currentNum) || isNaN(receivedNum)) {
    return true;
  }
  return receivedNum < currentNum;
}

module.exports = {
  createGeneration,
  nextGeneration,
  validateGeneration,
  isStaleGeneration
};
