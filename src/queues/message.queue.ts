import { Queue } from 'bullmq';
import { redisConnection } from '../lib/redis.js';
import { ms } from '../utils/ms.js';

export const messageQueue = new Queue('message-processing', {
  connection: redisConnection,
  defaultJobOptions: {
    removeOnComplete: true,
    removeOnFail: true,
  },
});

export const cleanStalejobs = async (): Promise<void> => {
  await messageQueue.drain();
  const cleaned = await messageQueue.clean(0, 100, 'failed');
  const cleanedDelayed = await messageQueue.clean(0, 100, 'delayed');
  console.log(`[Queue] Cleaned ${cleaned.length} failed + ${cleanedDelayed.length} stale delayed jobs on startup`);
};

export const enqueueMessage = async (phoneNumber: string): Promise<void> => {
  const jobId = `phone_${phoneNumber}`;

  // Remove any stale job with this ID before adding a new one
  const existingJob = await messageQueue.getJob(jobId);
  if (existingJob) {
    const state = await existingJob.getState();
    // Only skip if job is actively waiting/delayed — otherwise remove and re-add
    if (state === 'delayed' || state === 'waiting' || state === 'active') {
      console.log(`[Queue] Job ${jobId} already in state '${state}', skipping`);
      return;
    }
    await existingJob.remove();
  }

  await messageQueue.add(
    'process-message',
    { phoneNumber },
    {
      jobId,
      delay: ms('7s'),
      removeOnComplete: true,
      removeOnFail: true,
    },
  );
};
