const crypto = require('crypto');
const PDFDocument = require('pdfkit');
const { Report } = require('../models/Report');
const ApiError = require('../utils/ApiError');

const CLINICAL_DISCLAIMER =
  'DECISION-SUPPORT NOTICE: All AI-generated classifications, bounding-box detections, segmentation masks, and explainability heatmaps in this report are decision-support outputs only. They are NOT a confirmed medical diagnosis and require review and clinical interpretation by a qualified healthcare professional.';

class ReportService {
  generateReportNumber() {
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `BG-RPT-${datePart}-${rand}`;
  }

  buildReportContent({ patient, study, analysis, clinicianNotes = '' }) {
    const dob = patient.dateOfBirth
      ? new Date(patient.dateOfBirth).toISOString().slice(0, 10)
      : 'N/A';

    const probabilities = Array.isArray(analysis.classification?.probabilities)
      ? analysis.classification.probabilities
      : [];

    const detections = Array.isArray(analysis.detections) ? analysis.detections : [];
    const segRegions = analysis.segmentation?.maskData?.regions || [];

    const isMock = analysis.source === 'mock';
    const summarySourceTag = isMock
      ? 'SIMULATED MOCK AI OUTPUT (Not real clinical AI)'
      : 'External AI Model Output';

    const aiAnalysisSummary = `${summarySourceTag}: Primary classification "${
      analysis.classification?.label || 'N/A'
    }" with ${(Number(analysis.classification?.confidence || 0) * 100).toFixed(1)}% confidence. ${
      detections.length
    } localized region(s) detected and ${segRegions.length} segmented mask region(s) recorded.`;

    return {
      patientInformation: {
        patientCode: patient.patientCode,
        fullName: patient.fullName,
        dateOfBirth: dob,
        gender: patient.gender,
      },
      studyInformation: {
        studyCode: study.studyCode,
        modality: study.modality,
        bodyPart: study.bodyPart,
        studyDate: study.studyDate
          ? new Date(study.studyDate).toISOString().slice(0, 10)
          : 'N/A',
        clinicalIndication: study.clinicalIndication || 'Not specified',
      },
      imageReference: {
        imageId: String(analysis.imageReference?.imageId || ''),
        originalName: analysis.imageReference?.originalName || 'N/A',
        dimensions: `${analysis.imageReference?.width || 0} x ${
          analysis.imageReference?.height || 0
        } px`,
      },
      aiAnalysisSummary,
      classificationResults: {
        predictedClass: analysis.classification?.label || 'N/A',
        confidence: analysis.classification?.confidence ?? null,
        probabilities,
      },
      detectionFindings: detections.map((d) => ({
        label: d.label,
        confidence: d.confidence,
        severity: d.severity,
        bbox: d.bbox,
      })),
      segmentationFindings: {
        hasMask: Boolean(analysis.segmentation?.maskUrl || segRegions.length > 0),
        regions: segRegions.map((r) => ({
          label: r.label,
          areaPx: r.areaPx,
          percentage: r.percentage,
        })),
      },
      explainabilitySummary: {
        method: analysis.explainability?.method || 'N/A',
        peakActivationRegion: analysis.explainability?.peakActivationRegion || 'N/A',
        summary: analysis.explainability?.summary || 'No explainability summary available.',
      },
      modelInformation: {
        analysisId: String(analysis._id),
        source: analysis.source,
        modelVersion: analysis.modelVersion || 'N/A',
        processingDurationSec: analysis.processingDuration ?? null,
        processedAt: analysis.processingCompletedAt || analysis.updatedAt,
      },
      clinicianNotes: clinicianNotes || '',
      disclaimer: CLINICAL_DISCLAIMER,
    };
  }

  async createReportForAnalysis({ analysis, patient, study, userId, clinicianNotes = '' }) {
    if (analysis.status !== 'Completed') {
      throw new ApiError(400, 'Reports can only be generated for completed analyses.');
    }

    const reportContent = this.buildReportContent({
      patient,
      study,
      analysis,
      clinicianNotes,
    });

    const report = await Report.create({
      patientId: patient._id,
      studyId: study._id,
      analysisId: analysis._id,
      reportNumber: this.generateReportNumber(),
      reportContent,
      reviewStatus: 'pending_review',
      createdBy: userId,
    });

    return report;
  }

  generatePdfBuffer(report) {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 46, size: 'A4' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const c = report.reportContent || {};
      const primaryNavy = '#052659';
      const accentBlue = '#5483B3';
      const mutedText = '#5483B3';
      const borderBlue = '#7DA0CA';

      // Header Banner
      doc
        .fillColor(primaryNavy)
        .fontSize(20)
        .text('BoneGuard AI — Medical Imaging Report', { align: 'left' });
      doc
        .fontSize(10)
        .fillColor(mutedText)
        .text(
          `Report No: ${report.reportNumber}   |   Review Status: ${String(
            report.reviewStatus
          ).replace(/_/g, ' ').toUpperCase()}   |   Generated: ${new Date(
            report.createdAt
          ).toLocaleString()}`
        );
      doc.moveDown(0.5);
      doc
        .strokeColor(borderBlue)
        .lineWidth(1)
        .moveTo(46, doc.y)
        .lineTo(549, doc.y)
        .stroke();
      doc.moveDown(0.8);

      // Decision Support Disclaimer Box
      doc
        .fillColor('#052659')
        .fontSize(9.5)
        .text(c.disclaimer || CLINICAL_DISCLAIMER, {
          align: 'left',
        });
      doc.moveDown(0.9);

      const addSectionHeader = (title) => {
        doc.moveDown(0.3);
        doc.fillColor(accentBlue).fontSize(12).text(title);
        doc
          .strokeColor(borderBlue)
          .lineWidth(0.5)
          .moveTo(46, doc.y + 2)
          .lineTo(549, doc.y + 2)
          .stroke();
        doc.moveDown(0.4);
        doc.fillColor('#021024').fontSize(10);
      };

      // 1. Patient Information
      addSectionHeader('1. Patient Information');
      const p = c.patientInformation || {};
      doc.text(`Patient Code: ${p.patientCode || 'N/A'}    |    Full Name: ${p.fullName || 'N/A'}`);
      doc.text(`Date of Birth: ${p.dateOfBirth || 'N/A'}    |    Gender: ${p.gender || 'N/A'}`);

      // 2. Imaging Study Information
      addSectionHeader('2. Imaging Study Information');
      const s = c.studyInformation || {};
      doc.text(`Study Code: ${s.studyCode || 'N/A'}    |    Modality: ${s.modality || 'N/A'}    |    Body Part: ${s.bodyPart || 'N/A'}`);
      doc.text(`Study Date: ${s.studyDate || 'N/A'}    |    Clinical Indication: ${s.clinicalIndication || 'N/A'}`);

      // 3. Image Reference
      addSectionHeader('3. Image Reference');
      const img = c.imageReference || {};
      doc.text(`File: ${img.originalName || 'N/A'}    |    Dimensions: ${img.dimensions || 'N/A'}    |    Image ID: ${img.imageId || 'N/A'}`);

      // 4. AI Analysis Summary
      addSectionHeader('4. AI Analysis Summary');
      doc.text(c.aiAnalysisSummary || 'No summary recorded.');

      // 5. Classification Results
      addSectionHeader('5. Classification Results');
      const cls = c.classificationResults || {};
      doc.text(
        `Predicted Class: ${cls.predictedClass || 'N/A'} (Confidence: ${
          cls.confidence !== null && cls.confidence !== undefined
            ? `${(cls.confidence * 100).toFixed(1)}%`
            : 'N/A'
        })`
      );
      if (Array.isArray(cls.probabilities) && cls.probabilities.length > 0) {
        cls.probabilities.forEach((item) => {
          doc.text(`  • ${item.label}: ${(Number(item.probability) * 100).toFixed(1)}%`);
        });
      }

      // 6. Detection Findings
      addSectionHeader('6. Detection Findings');
      const dets = Array.isArray(c.detectionFindings) ? c.detectionFindings : [];
      if (dets.length === 0) {
        doc.text('No localized detections recorded.');
      } else {
        dets.forEach((d, idx) => {
          doc.text(
            `  ${idx + 1}. ${d.label} — Confidence: ${(Number(d.confidence) * 100).toFixed(
              1
            )}% | Severity: ${d.severity} | BBox: [x:${d.bbox?.x}, y:${d.bbox?.y}, w:${
              d.bbox?.width
            }, h:${d.bbox?.height}]`
          );
        });
      }

      // 7. Segmentation Findings
      addSectionHeader('7. Segmentation Findings');
      const segRegions = c.segmentationFindings?.regions || [];
      if (segRegions.length === 0) {
        doc.text('No segmentation regions recorded.');
      } else {
        segRegions.forEach((r, idx) => {
          doc.text(`  ${idx + 1}. ${r.label} — Area: ${r.areaPx} px (${r.percentage}%)`);
        });
      }

      // 8. Explainability Summary
      addSectionHeader('8. Explainability Summary');
      const exp = c.explainabilitySummary || {};
      doc.text(`Method: ${exp.method || 'N/A'} | Peak Region: ${exp.peakActivationRegion || 'N/A'}`);
      doc.text(exp.summary || 'N/A');

      // 9. Model Information
      addSectionHeader('9. Model Information');
      const mdl = c.modelInformation || {};
      doc.text(
        `Source: ${String(mdl.source || 'mock').toUpperCase()} | Model Version: ${
          mdl.modelVersion || 'N/A'
        } | Processing Time: ${mdl.processingDurationSec ?? 'N/A'}s`
      );

      // 10. Review Status & 11. Clinician Notes
      addSectionHeader('10. Review Status & 11. Clinician Notes');
      doc.text(
        `Review Status: ${String(report.reviewStatus || 'pending_review').replace(/_/g, ' ')}`
      );
      doc.text(`Clinician Notes: ${c.clinicianNotes || 'No clinician notes entered yet.'}`);

      doc.end();
    });
  }
}

module.exports = new ReportService();
