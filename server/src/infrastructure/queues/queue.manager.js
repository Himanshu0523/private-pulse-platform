const queues = require('./queues');

class QueueManager {
  getQueue(name) {
    return queues[name] || null;
  }

  async addJob(queueName, jobName, data, options = {}) {
    const queue = this.getQueue(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }
    return await queue.add(jobName, data, options);
  }
}

module.exports = new QueueManager();
