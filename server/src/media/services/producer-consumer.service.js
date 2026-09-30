/**
 * ProducerConsumerService
 * Handles stream production and consumption on Mediasoup transports with state machine tracking.
 */

const transportService = require('./transport.service');
const sfuScheduler = require('./sfu-scheduler');
const { transition: transitionProducer, PRODUCER_STATES } = require('../state/producer.state');
const { transition: transitionConsumer, CONSUMER_STATES } = require('../state/consumer.state');
const { MediaError, MEDIA_ERRORS } = require('../signaling/errors');

class ProducerConsumerService {
  constructor() {
    this.producers = new Map(); // producerId -> record
    this.consumers = new Map(); // consumerId -> record
  }

  /**
   * Creates a Producer on a participant's send transport.
   */
  async produce({ transportId, participantSession, mediaSession, kind, rtpParameters, appData = {} }) {
    const transportRecord = transportService.getTransport(transportId);
    if (!transportRecord) {
      throw new MediaError(MEDIA_ERRORS.TRANSPORT_NOT_FOUND, "Send transport not found");
    }
    if (transportRecord.participantSessionId !== participantSession.id) {
      throw new MediaError(MEDIA_ERRORS.TRANSPORT_NOT_OWNED, "Transport not owned by participant");
    }

    const rtcProducer = await transportRecord.rtcTransport.produce({
      kind,
      rtpParameters,
      appData
    });

    const producerRecord = {
      id: rtcProducer.id,
      participantSessionId: participantSession.id,
      mediaSessionId: mediaSession.id,
      kind,
      state: PRODUCER_STATES.ACTIVE,
      updatedAt: new Date(),
      rtcProducer
    };

    rtcProducer.on('transportclose', () => {
      this.closeProducer(producerRecord.id);
    });

    this.producers.set(rtcProducer.id, producerRecord);
    return producerRecord;
  }

  /**
   * Creates a Consumer on a participant's recv transport.
   */
  async consume({ transportId, producerId, participantSession, mediaSession, rtpCapabilities }) {
    const transportRecord = transportService.getTransport(transportId);
    if (!transportRecord) {
      throw new MediaError(MEDIA_ERRORS.TRANSPORT_NOT_FOUND, "Recv transport not found");
    }
    if (transportRecord.participantSessionId !== participantSession.id) {
      throw new MediaError(MEDIA_ERRORS.TRANSPORT_NOT_OWNED, "Transport not owned by participant");
    }

    const producerRecord = this.producers.get(producerId);
    if (!producerRecord || producerRecord.state === PRODUCER_STATES.CLOSED) {
      throw new MediaError(MEDIA_ERRORS.PRODUCER_NOT_FOUND, "Target producer not found or closed");
    }

    const router = sfuScheduler.getRouter(mediaSession.id);
    if (!router || !router.canConsume({ producerId, rtpCapabilities })) {
      throw new MediaError(MEDIA_ERRORS.INVALID_REQUEST, "Router cannot consume producer with given RTP capabilities");
    }

    const rtcConsumer = await transportRecord.rtcTransport.consume({
      producerId,
      rtpCapabilities,
      paused: true // Mediasoup best practice: start paused until client confirms
    });

    const consumerRecord = {
      id: rtcConsumer.id,
      producerId,
      participantSessionId: participantSession.id,
      mediaSessionId: mediaSession.id,
      kind: rtcConsumer.kind,
      state: CONSUMER_STATES.PAUSED,
      updatedAt: new Date(),
      rtcConsumer,
      rtpParameters: rtcConsumer.rtpParameters
    };

    rtcConsumer.on('transportclose', () => {
      this.closeConsumer(consumerRecord.id);
    });

    rtcConsumer.on('producerclose', () => {
      this.closeConsumer(consumerRecord.id);
    });

    this.consumers.set(rtcConsumer.id, consumerRecord);
    return consumerRecord;
  }

  async resumeConsumer(consumerId, participantSessionId) {
    const record = this.consumers.get(consumerId);
    if (!record) {
      throw new MediaError(MEDIA_ERRORS.CONSUMER_NOT_FOUND, "Consumer not found");
    }
    if (record.participantSessionId !== participantSessionId) {
      throw new MediaError(MEDIA_ERRORS.CONSUMER_NOT_OWNED, "Consumer not owned by participant");
    }

    await record.rtcConsumer.resume();
    transitionConsumer(record, CONSUMER_STATES.ACTIVE);
    return record;
  }

  async pauseConsumer(consumerId, participantSessionId) {
    const record = this.consumers.get(consumerId);
    if (!record) {
      throw new MediaError(MEDIA_ERRORS.CONSUMER_NOT_FOUND, "Consumer not found");
    }
    if (record.participantSessionId !== participantSessionId) {
      throw new MediaError(MEDIA_ERRORS.CONSUMER_NOT_OWNED, "Consumer not owned by participant");
    }

    await record.rtcConsumer.pause();
    transitionConsumer(record, CONSUMER_STATES.PAUSED);
    return record;
  }

  closeProducer(producerId) {
    const record = this.producers.get(producerId);
    if (record) {
      if (record.state !== PRODUCER_STATES.CLOSED) {
        transitionProducer(record, PRODUCER_STATES.CLOSED);
      }
      record.rtcProducer.close();
      this.producers.delete(producerId);
    }
  }

  closeConsumer(consumerId) {
    const record = this.consumers.get(consumerId);
    if (record) {
      if (record.state !== CONSUMER_STATES.CLOSED) {
        transitionConsumer(record, CONSUMER_STATES.CLOSED);
      }
      record.rtcConsumer.close();
      this.consumers.delete(consumerId);
    }
  }

  getProducer(producerId) {
    return this.producers.get(producerId) || null;
  }

  getConsumer(consumerId) {
    return this.consumers.get(consumerId) || null;
  }
}

module.exports = new ProducerConsumerService();
