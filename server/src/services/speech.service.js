const axios = require('axios');
const FormData = require('form-data');

/**
 * Transcribes audio chunk using Groq Whisper API (whisper-large-v3)
 * @param {Buffer} audioBuffer - Binary audio buffer
 * @param {string} mimeType - MIME type of audio (e.g. 'audio/webm')
 * @returns {Promise<string>} Transcribed text string
 */
const transcribeAudioChunk = async (audioBuffer, mimeType = 'audio/webm') => {
  try {
    if (!process.env.GROQ_API_KEY) {
      console.warn('GROQ_API_KEY is not set in environment variables.');
      return '';
    }

    const formData = new FormData();
    formData.append('file', audioBuffer, {
      filename: 'audio-chunk.webm',
      contentType: mimeType,
    });
    formData.append('model', 'whisper-large-v3');
    formData.append('response_format', 'json');

    // Using Groq Whisper API for high-speed, cost-effective transcription
    const response = await axios.post(
      'https://api.groq.com/openai/v1/audio/transcriptions',
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
      }
    );

    return response.data.text ? response.data.text.trim() : '';
  } catch (error) {
    console.error('Speech-to-Text Transcription Error:', error.response?.data || error.message);
    throw new Error('Failed to transcribe audio chunk.');
  }
};

module.exports = {
  transcribeAudioChunk,
};