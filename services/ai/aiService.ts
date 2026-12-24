import { AppConfig } from '../../constants/config';
import {
  AudioAnalysisResult,
  AudioSensitivity,
  RiskAnalysisResult,
} from '../../types';

export async function analyzeAreaRisk(params: {
  latitude: number;
  longitude: number;
}): Promise<RiskAnalysisResult> {
  const localHour = new Date().getHours();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${AppConfig.aiBackendUrl}/api/v1/risk/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        latitude: params.latitude,
        longitude: params.longitude,
        local_hour: localHour,
      }),
      signal: controller.signal,
    });

    if (res.ok) {
      const data = await res.json();
      return {
        riskLevel: data.risk_level,
        dataAvailable: data.data_available,
        nearbyVerifiedIncidents: data.nearby_verified_incidents,
        reason: data.reason,
        dataSource: data.data_source,
        confidence: data.confidence,
        limitations: data.limitations,
        lastUpdated: data.last_updated,
      };
    }
  } catch {
    // Fallback to transparent on-device contextual assessment when AI backend is offline
  } finally {
    clearTimeout(timer);
  }

  const isLateNight = localHour >= 22 || localHour <= 4;
  return {
    riskLevel: isLateNight ? 'elevated_caution' : 'unknown',
    dataAvailable: false,
    nearbyVerifiedIncidents: 0,
    reason: isLateNight
      ? 'Late-night hours detected; exercise heightened situational awareness. No verified local incident dataset is connected.'
      : 'No verified local crime or incident dataset is connected for this area.',
    dataSource: 'On-device context only (AI backend offline; no crime dataset)',
    confidence: isLateNight ? 0.25 : 0.0,
    limitations:
      'AEGIS does not fabricate crime statistics and cannot predict crime with certainty.',
    lastUpdated: new Date().toISOString(),
  };
}

export async function analyzeAudioDistress(params: {
  rmsDb: number;
  transcript?: string;
  customKeywords: string[];
  sensitivity: AudioSensitivity;
}): Promise<AudioAnalysisResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(`${AppConfig.aiBackendUrl}/api/v1/audio/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rms_db: params.rmsDb,
        transcript: params.transcript || null,
        custom_keywords: params.customKeywords,
        sensitivity: params.sensitivity,
      }),
      signal: controller.signal,
    });

    if (res.ok) {
      const data = await res.json();
      return {
        distressDetected: data.distress_detected,
        triggerConfirmation: data.trigger_confirmation,
        confidence: data.confidence,
        matchedKeywords: data.matched_keywords,
        reason: data.reason,
        disclaimer: data.disclaimer,
      };
    }
  } catch {
    // On-device fallback heuristic
  } finally {
    clearTimeout(timer);
  }

  const thresholds: Record<AudioSensitivity, number> = {
    low: -10,
    medium: -18,
    high: -26,
  };
  const threshold = thresholds[params.sensitivity];
  const matchedKeywords = params.transcript
    ? params.customKeywords.filter((kw) =>
        params.transcript!.toLowerCase().includes(kw.toLowerCase().trim())
      )
    : [];
  const loudSpike = params.rmsDb >= threshold;
  const distressDetected = matchedKeywords.length > 0 || loudSpike;

  let confidence = 0;
  if (matchedKeywords.length > 0 && loudSpike) confidence = 0.75;
  else if (matchedKeywords.length > 0) confidence = 0.65;
  else if (loudSpike) confidence = 0.45;

  return {
    distressDetected,
    triggerConfirmation: distressDetected,
    confidence,
    matchedKeywords,
    reason: distressDetected
      ? `Detected ${matchedKeywords.length > 0 ? `keyword(s): ${matchedKeywords.join(', ')}` : `elevated audio (${params.rmsDb.toFixed(1)} dB)`}`
      : 'Audio level within normal range',
    disclaimer:
      'Audio monitoring cannot reliably detect violence from sound alone. User confirmation is always required.',
  };
}
