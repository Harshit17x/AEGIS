import { analyzeAreaRisk, analyzeAudioDistress } from '../services/ai/aiService';

describe('AEGIS AI Service Fallbacks', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
  });

  afterEach(() => {
    const pending = jest.getTimerCount();
    jest.restoreAllMocks();
    jest.useRealTimers();
    expect(pending).toBe(0);
  });

  test('analyzeAreaRisk never fabricates crime data when backend is offline', async () => {
    const res = await analyzeAreaRisk({ latitude: 19.076, longitude: 72.8777 });
    expect(res.dataAvailable).toBe(false);
    expect(res.nearbyVerifiedIncidents).toBe(0);
    expect(res.limitations.toLowerCase()).toContain('cannot predict crime');
  });

  test('analyzeAudioDistress detects configured distress keywords and requires confirmation', async () => {
    const res = await analyzeAudioDistress({
      rmsDb: -35,
      transcript: 'Please help me right now',
      customKeywords: ['help', 'sos'],
      sensitivity: 'medium',
    });
    expect(res.distressDetected).toBe(true);
    expect(res.triggerConfirmation).toBe(true);
    expect(res.matchedKeywords).toContain('help');
    expect(res.disclaimer.toLowerCase()).toContain('confirmation');
  });

  test('analyzeAudioDistress stays quiet on normal ambient audio without keywords', async () => {
    const res = await analyzeAudioDistress({
      rmsDb: -42,
      transcript: 'Walking home safely',
      customKeywords: ['help', 'sos'],
      sensitivity: 'medium',
    });
    expect(res.distressDetected).toBe(false);
    expect(res.triggerConfirmation).toBe(false);
  });
});
