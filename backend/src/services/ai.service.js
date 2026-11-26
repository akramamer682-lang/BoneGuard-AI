const axios = require('axios');
const crypto = require('crypto');
const env = require('../config/environment');
const { Analysis } = require('../models/Analysis');
const { Study } = require('../models/Study');
const storageService = require('./storage.service');
const { normalizeExternalResponse } = require('./ai.adapter');
const notificationService = require('./notification.service');

const activeTimers = new Set();

function buildDeterministicSeed(input) {
  const hash = crypto.createHash('sha256').update(String(input)).digest();
  return hash.readUInt32BE(0);
}

/**
 * Generates realistic, clearly labeled MOCK AI payloads aligned to actual image dimensions.
 * Every mock payload explicitly sets source = 'mock' so clinicians and UI never mistake it
 * for a real medical AI diagnosis.
 */
function generateMockAiResult({ analysis, study }) {
  const width = analysis.imageReference?.width || 1024;
  const height = analysis.imageReference?.height || 1024;
  const seed = buildDeterministicSeed(`${analysis._id}-${study?.bodyPart || 'Bone'}`);

  const bodyPart = study?.bodyPart || 'Distal Radius';
  const scenarios = [
    {
      label: 'Suspected Hairline / Cortical Fracture',
      confidence: 0.89,
      probs: [
        { label: 'Suspected Hairline / Cortical Fracture', probability: 0.89 },
        { label: 'Normal Bone Architecture', probability: 0.07 },
        { label: 'Osteopenic Density Change', probability: 0.03 },
        { label: 'Joint Space Narrowing', probability: 0.01 },
      ],
      detLabel: `${bodyPart} Cortical Discontinuity`,
      severity: 'high',
    },
    {
      label: 'Normal Bone Architecture (Simulated)',
      confidence: 0.92,
      probs: [
        { label: 'Normal Bone Architecture (Simulated)', probability: 0.92 },
        { label: 'Suspected Hairline / Cortical Fracture', probability: 0.05 },
        { label: 'Osteopenic Density Change', probability: 0.02 },
        { label: 'Joint Space Narrowing', probability: 0.01 },
      ],
      detLabel: `${bodyPart} Trabecular Region of Interest`,
      severity: 'low',
    },
    {
      label: 'Osteopenic Density Alteration',
      confidence: 0.84,
      probs: [
        { label: 'Osteopenic Density Alteration', probability: 0.84 },
        { label: 'Normal Bone Architecture', probability: 0.10 },
        { label: 'Suspected Hairline / Cortical Fracture', probability: 0.04 },
        { label: 'Joint Space Narrowing', probability: 0.02 },
      ],
      detLabel: `${bodyPart} Decreased Cortical Density Zone`,
      severity: 'moderate',
    },
  ];

  const scenario = scenarios[seed % scenarios.length];

  const box1X = Math.round(width * (0.28 + ((seed % 15) / 100)));
  const box1Y = Math.round(height * (0.30 + (((seed >> 4) % 15) / 100)));
  const box1W = Math.round(width * 0.24);
  const box1H = Math.round(height * 0.22);

  const box2X = Math.round(width * 0.52);
  const box2Y = Math.round(height * 0.46);
  const box2W = Math.round(width * 0.16);
  const box2H = Math.round(height * 0.14);

  const centerX = box1X + Math.round(box1W / 2);
  const centerY = box1Y + Math.round(box1H / 2);

  // Segmentation polygons in original image pixel coordinate space
  const segmentationRegions = [
    {
      label: `${bodyPart} Cortical Boundary`,
      areaPx: Math.round(box1W * box1H * 0.72),
      percentage: 14.6,
      color: '#5483B3',
      polygon: [
        [box1X + 8, box1Y + 14],
        [box1X + Math.round(box1W * 0.55), box1Y + 4],
        [box1X + box1W - 6, box1Y + Math.round(box1H * 0.4)],
        [box1X + box1W - 14, box1Y + box1H - 8],
        [box1X + Math.round(box1W * 0.3), box1Y + box1H - 4],
        [box1X + 4, box1Y + Math.round(box1H * 0.55)],
      ],
    },
    {
      label: 'Trabecular Attenuation Mask',
      areaPx: Math.round(box2W * box2H * 0.65),
      percentage: 6.2,
      color: '#C28A42',
      polygon: [
        [box2X + 4, box2Y + 10],
        [box2X + box2W - 10, box2Y + 4],
        [box2X + box2W - 4, box2Y + box2H - 10],
        [box2X + 10, box2Y + box2H - 4],
      ],
    },
  ];

  // Grad-CAM hotspots in normalized [0..1] coordinates relative to original image
  const heatmapHotspots = [
    {
      xNorm: Number((centerX / width).toFixed(3)),
      yNorm: Number((centerY / height).toFixed(3)),
      radiusNorm: 0.16,
      intensity: 0.94,
    },
    {
      xNorm: Number(((box2X + box2W / 2) / width).toFixed(3)),
      yNorm: Number(((box2Y + box2H / 2) / height).toFixed(3)),
      radiusNorm: 0.11,
      intensity: 0.62,
    },
  ];

  const processingTime = Number((1.2 + ((seed % 20) / 10)).toFixed(2));

  return {
    success: true,
    analysisId: String(analysis._id),
    modelVersion: 'BoneGuard-Mock-Sim-v1.0.0',
    processingTime,
    classification: {
      label: scenario.label,
      confidence: scenario.confidence,
      probabilities: scenario.probs,
    },
    detections: [
      {
        id: 'det-1',
        label: scenario.detLabel,
        confidence: Number((scenario.confidence - 0.02).toFixed(2)),
        severity: scenario.severity,
        bbox: {
          x: box1X,
          y: box1Y,
          width: box1W,
          height: box1H,
        },
      },
      {
        id: 'det-2',
        label: 'Secondary Bone Mineral Region',
        confidence: 0.76,
        severity: 'low',
        bbox: {
          x: box2X,
          y: box2Y,
          width: box2W,
          height: box2H,
        },
      },
    ],
    segmentation: {
      maskUrl: null,
      maskData: {
        coordinateSpace: { width, height },
        regions: segmentationRegions,
      },
    },
    explainability: {
      heatmapUrl: null,
      heatmapData: {
        coordinateSpace: { width, height },
        hotspots: heatmapHotspots,
      },
      method: 'Grad-CAM++ (Simulated Mock)',
      summary: `Simulated attribution highlights peak gradient sensitivity near (${centerX}px, ${centerY}px) within the ${bodyPart} region. Mock output for platform verification only.`,
      peakActivationRegion: `${bodyPart} (${centerX}, ${centerY})`,
    },
    source: 'mock',
  };
}

class AiService {
  getProviderInfo() {
    return {
      provider: env.aiProvider,
      externalConfigured: Boolean(env.aiApiUrl),
      timeoutMs: env.aiApiTimeout,
      modeDescription:
        env.aiProvider === 'external'
          ? 'Connected to external AI inference API'
          : 'Development Mock AI Simulation Provider (results labeled source=mock)',
    };
  }

  async _callExternalApi({ analysis, study }) {
    if (!env.aiApiUrl) {
      throw new Error('AI_PROVIDER is set to external, but AI_API_URL is not configured.');
    }

    const imageBuffer = await storageService.getFile(analysis.imageReference.storageKey);
    const base64Image = imageBuffer.toString('base64');

    const headers = {
      'Content-Type': 'application/json',
    };
    if (env.aiApiKey) {
      headers.Authorization = `Bearer ${env.aiApiKey}`;
    }

    const response = await axios.post(
      `${env.aiApiUrl.replace(/\/+$/, '')}/analyze`,
      {
        analysisId: String(analysis._id),
        studyId: String(study._id),
        modality: study.modality,
        bodyPart: study.bodyPart,
        image: {
          filename: analysis.imageReference.originalName,
          mimeType: analysis.imageReference.mimeType,
          width: analysis.imageReference.width,
          height: analysis.imageReference.height,
          contentBase64: base64Image,
        },
      },
      {
        headers,
        timeout: env.aiApiTimeout,
      }
    );

    // Support async external AI job contract (202 Accepted + jobId)
    if (response.status === 202 && response.data?.jobId) {
      return {
        asyncPending: true,
        externalJobId: String(response.data.jobId),
      };
    }

    const normalized = normalizeExternalResponse(response.data, {
      analysisId: analysis._id,
      imageDims: {
        width: analysis.imageReference.width || 1024,
        height: analysis.imageReference.height || 1024,
      },
    });

    return { asyncPending: false, result: normalized };
  }

  async checkExternalStatus(analysis) {
    if (!env.aiApiUrl || !analysis.externalJobId) {
      return analysis;
    }

    const headers = {};
    if (env.aiApiKey) {
      headers.Authorization = `Bearer ${env.aiApiKey}`;
    }

    try {
      const response = await axios.get(
        `${env.aiApiUrl.replace(/\/+$/, '')}/jobs/${encodeURIComponent(analysis.externalJobId)}`,
        {
          headers,
          timeout: env.aiApiTimeout,
        }
      );

      const jobStatus = String(response.data?.status || '').toLowerCase();
      if (jobStatus === 'completed' || jobStatus === 'succeeded') {
        const normalized = normalizeExternalResponse(response.data, {
          analysisId: analysis._id,
          imageDims: {
            width: analysis.imageReference.width || 1024,
            height: analysis.imageReference.height || 1024,
          },
        });
        return await this._markCompleted(analysis._id, normalized);
      }

      if (jobStatus === 'failed' || jobStatus === 'error') {
        return await this._markFailed(
          analysis._id,
          response.data?.error || 'External AI job failed.'
        );
      }

      return analysis;
    } catch (error) {
      return analysis;
    }
  }

  async _markCompleted(analysisId, normalized) {
    const completedAt = new Date();
    const existing = await Analysis.findById(analysisId);
    if (!existing) return null;

    const startedAt = existing.processingStartedAt || existing.createdAt || completedAt;
    const durationSec =
      normalized.processingTime > 0
        ? normalized.processingTime
        : Number(((completedAt.getTime() - startedAt.getTime()) / 1000).toFixed(2));

    existing.status = 'Completed';
    existing.processingCompletedAt = completedAt;
    existing.processingDuration = durationSec;
    existing.classification = normalized.classification;
    existing.detections = normalized.detections;
    existing.segmentation = normalized.segmentation;
    existing.explainability = normalized.explainability;
    existing.modelVersion = normalized.modelVersion;
    existing.source = normalized.source;
    existing.errorMessage = null;
    await existing.save();

    await Study.findByIdAndUpdate(existing.studyId, { status: 'reviewed' });
    await notificationService.logActivity({
      userId: existing.createdBy,
      action: 'ANALYSIS_COMPLETED',
      resourceType: 'Analysis',
      resourceId: existing._id,
      metadata: {
        source: existing.source,
        modelVersion: existing.modelVersion,
        label: existing.classification?.label,
      },
    });

    return existing;
  }

  async _markFailed(analysisId, reason) {
    const existing = await Analysis.findById(analysisId);
    if (!existing) return null;

    existing.status = 'Failed';
    existing.processingCompletedAt = new Date();
    existing.errorMessage = reason || 'AI analysis processing failed.';
    await existing.save();

    await notificationService.logActivity({
      userId: existing.createdBy,
      action: 'ANALYSIS_FAILED',
      resourceType: 'Analysis',
      resourceId: existing._id,
      metadata: { error: existing.errorMessage },
    });

    return existing;
  }

  /**
   * Queues an analysis job and runs it asynchronously without blocking the HTTP response.
   */
  async enqueueAnalysis(analysisId) {
    const analysis = await Analysis.findById(analysisId);
    if (!analysis) return null;

    const study = await Study.findById(analysis.studyId);

    analysis.status = 'Queued';
    analysis.errorMessage = null;
    await analysis.save();

    if (study) {
      study.status = 'in_analysis';
      await study.save();
    }

    if (env.aiProvider === 'external') {
      if (env.isVercel) {
        try {
          await Analysis.findByIdAndUpdate(analysisId, {
            status: 'Processing',
            processingStartedAt: new Date(),
            source: 'real',
          });
          const refreshed = await Analysis.findById(analysisId);
          const externalOutcome = await this._callExternalApi({
            analysis: refreshed,
            study,
          });

          if (externalOutcome.asyncPending) {
            await Analysis.findByIdAndUpdate(analysisId, {
              externalJobId: externalOutcome.externalJobId,
              status: 'Processing',
            });
          } else {
            await this._markCompleted(analysisId, externalOutcome.result);
          }
        } catch (error) {
          await this._markFailed(
            analysisId,
            error?.response?.data?.message || error.message || 'External AI service error'
          );
        }
        return await Analysis.findById(analysisId);
      }

      setImmediate(async () => {
        try {
          await Analysis.findByIdAndUpdate(analysisId, {
            status: 'Processing',
            processingStartedAt: new Date(),
            source: 'real',
          });
          const refreshed = await Analysis.findById(analysisId);
          const externalOutcome = await this._callExternalApi({
            analysis: refreshed,
            study,
          });

          if (externalOutcome.asyncPending) {
            await Analysis.findByIdAndUpdate(analysisId, {
              externalJobId: externalOutcome.externalJobId,
              status: 'Processing',
            });
          } else {
            await this._markCompleted(analysisId, externalOutcome.result);
          }
        } catch (error) {
          await this._markFailed(
            analysisId,
            error?.response?.data?.message || error.message || 'External AI service error'
          );
        }
      });

      return analysis;
    }

    if (env.isVercel) {
      analysis.processingStartedAt = new Date();
      await analysis.save();
      return analysis;
    }

    // Mock AI asynchronous processing pipeline
    const delayMs = env.isTest ? 50 : Math.max(200, env.aiMockSimulateDelayMs);
    const halfDelay = Math.max(20, Math.floor(delayMs / 2));

    const timer1 = setTimeout(async () => {
      activeTimers.delete(timer1);
      try {
        const current = await Analysis.findById(analysisId);
        if (!current) return;
        current.status = 'Processing';
        current.processingStartedAt = new Date();
        await current.save();

        const timer2 = setTimeout(async () => {
          activeTimers.delete(timer2);
          try {
            const latest = await Analysis.findById(analysisId);
            if (!latest) return;

            const shouldFail =
              latest.simulateFailure ||
              (env.aiMockFailureRate > 0 && Math.random() < env.aiMockFailureRate);

            if (shouldFail) {
              await this._markFailed(
                analysisId,
                'Simulated mock AI inference failure (test/dev mode).'
              );
              return;
            }

            const mockResult = generateMockAiResult({
              analysis: latest,
              study,
            });
            await this._markCompleted(analysisId, mockResult);
          } catch (err) {
            await this._markFailed(analysisId, err.message);
          }
        }, halfDelay);
        timer2.unref?.();
        activeTimers.add(timer2);
      } catch (err) {
        await this._markFailed(analysisId, err.message);
      }
    }, halfDelay);
    timer1.unref?.();
    activeTimers.add(timer1);

    return analysis;
  }

  async syncMockProgressIfServerless(analysis) {
    if (
      !env.isVercel ||
      !analysis ||
      analysis.source !== 'mock' ||
      !['Queued', 'Processing'].includes(analysis.status)
    ) {
      return analysis;
    }

    const startedAt = analysis.processingStartedAt || analysis.updatedAt || analysis.createdAt;
    const elapsedMs = Date.now() - new Date(startedAt).getTime();
    const totalDelayMs = Math.max(400, Math.min(2000, env.aiMockSimulateDelayMs || 1200));
    const halfDelayMs = Math.floor(totalDelayMs / 2);

    if (elapsedMs < halfDelayMs) {
      return analysis;
    }

    if (elapsedMs < totalDelayMs && analysis.status === 'Queued') {
      analysis.status = 'Processing';
      await analysis.save();
      return analysis;
    }

    const shouldFail =
      analysis.simulateFailure ||
      (env.aiMockFailureRate > 0 && Math.random() < env.aiMockFailureRate);

    if (shouldFail) {
      return await this._markFailed(
        analysis._id,
        'Simulated mock AI inference failure (test/dev mode).'
      );
    }

    const study = await Study.findById(analysis.studyId);
    const mockResult = generateMockAiResult({ analysis, study });
    return await this._markCompleted(analysis._id, mockResult);
  }

  clearPendingTimers() {
    for (const t of activeTimers) {
      clearTimeout(t);
    }
    activeTimers.clear();
  }
}

module.exports = new AiService();
