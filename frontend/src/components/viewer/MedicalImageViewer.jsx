import { useState, useRef, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSearchPlus,
  faSearchMinus,
  faCompressArrowsAlt,
  faRedo,
  faExpand,
  faEye,
  faLayerGroup,
  faDrawPolygon,
  faFire,
  faColumns,
} from '@fortawesome/free-solid-svg-icons';

/**
 * BoneGuard Medical Image Viewer
 * Preserves original image dimensions & pixel coordinate space for bounding boxes,
 * segmentation polygons, and Grad-CAM heatmaps.
 * Architected as a modular viewport so Cornerstone.js can be plugged in later for DICOM series.
 */
export function MedicalImageViewer({
  imageUrl,
  imageAlt = 'Medical radiograph',
  naturalWidth = 1024,
  naturalHeight = 1024,
  detections = [],
  segmentation = null,
  explainability = null,
  initialOpacity = 0.6,
}) {
  const containerRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });

  const [showOriginalOnly, setShowOriginalOnly] = useState(false);
  const [showDetections, setShowDetections] = useState(true);
  const [showSegmentation, setShowSegmentation] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [compareSideBySide, setCompareSideBySide] = useState(false);

  const [segOpacity, setSegOpacity] = useState(initialOpacity);
  const [heatmapOpacity, setHeatmapOpacity] = useState(initialOpacity);
  const [imgDims, setImgDims] = useState({
    width: naturalWidth || 1024,
    height: naturalHeight || 1024,
  });

  useEffect(() => {
    setImgDims({
      width: naturalWidth || 1024,
      height: naturalHeight || 1024,
    });
  }, [naturalWidth, naturalHeight]);

  const handleImageLoad = (e) => {
    if (e.target.naturalWidth && e.target.naturalHeight) {
      setImgDims({
        width: e.target.naturalWidth,
        height: e.target.naturalHeight,
      });
    }
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const fitToScreen = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    setZoom((z) => Math.max(0.4, Math.min(5, Number((z + delta).toFixed(2)))));
  };

  const handleMouseDown = (e) => {
    setDragging(true);
    dragStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handleMouseMove = (e) => {
    if (!dragging) return;
    setPan({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  };

  const handleMouseUp = () => setDragging(false);

  const segRegions = segmentation?.maskData?.regions || [];
  const hotspots = explainability?.heatmapData?.hotspots || [];

  const renderViewport = (withOverlays) => (
    <div
      className="relative w-full h-[460px] bg-[#021024] rounded-md overflow-hidden select-none cursor-grab active:cursor-grabbing flex items-center justify-center border border-palette-steel/45"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
        className="relative max-w-full max-h-full flex items-center justify-center transition-transform duration-75"
      >
        <div className="relative inline-block">
          <img
            src={imageUrl}
            alt={imageAlt}
            onLoad={handleImageLoad}
            draggable={false}
            className="max-h-[430px] w-auto block object-contain"
          />

          {/* Coordinate-preserved SVG Overlay Layer */}
          {withOverlays && !showOriginalOnly && (
            <svg
              viewBox={`0 0 ${imgDims.width} ${imgDims.height}`}
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              <defs>
                {hotspots.map((spot, idx) => (
                  <radialGradient
                    key={`grad-${idx}`}
                    id={`gradcam-spot-${idx}`}
                    cx="50%"
                    cy="50%"
                    r="50%"
                  >
                    <stop offset="0%" stopColor="#EF4444" stopOpacity={spot.intensity ?? 0.9} />
                    <stop offset="45%" stopColor="#F59E0B" stopOpacity={0.55} />
                    <stop offset="75%" stopColor="#3B82F6" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                  </radialGradient>
                ))}
              </defs>

              {/* Grad-CAM Heatmap Overlay */}
              {showHeatmap && hotspots.length > 0 && (
                <g style={{ opacity: heatmapOpacity }}>
                  {hotspots.map((spot, idx) => (
                    <circle
                      key={`spot-${idx}`}
                      cx={(spot.xNorm ?? 0.5) * imgDims.width}
                      cy={(spot.yNorm ?? 0.5) * imgDims.height}
                      r={(spot.radiusNorm ?? 0.15) * Math.max(imgDims.width, imgDims.height)}
                      fill={`url(#gradcam-spot-${idx})`}
                    />
                  ))}
                </g>
              )}

              {/* Segmentation Polygons */}
              {showSegmentation && segRegions.length > 0 && (
                <g style={{ opacity: segOpacity }}>
                  {segRegions.map((region, idx) => {
                    if (!Array.isArray(region.polygon) || region.polygon.length === 0) {
                      return null;
                    }
                    const pointsStr = region.polygon.map((pt) => `${pt[0]},${pt[1]}`).join(' ');
                    return (
                      <polygon
                        key={`seg-${idx}`}
                        points={pointsStr}
                        fill={region.color || '#5483B3'}
                        fillOpacity={0.45}
                        stroke={region.color || '#C1E8FF'}
                        strokeWidth={Math.max(2, imgDims.width * 0.004)}
                      />
                    );
                  })}
                </g>
              )}

              {/* Object Detection Bounding Boxes */}
              {showDetections &&
                detections.map((det, idx) => {
                  const box = det.bbox || {};
                  const strokeW = Math.max(2, imgDims.width * 0.004);
                  const fontSize = Math.max(12, Math.round(imgDims.width * 0.022));
                  return (
                    <g key={det.id || idx}>
                      <rect
                        x={box.x}
                        y={box.y}
                        width={box.width}
                        height={box.height}
                        fill="rgba(125, 160, 202, 0.14)"
                        stroke="#F59E0B"
                        strokeWidth={strokeW}
                      />
                      <rect
                        x={box.x}
                        y={Math.max(0, box.y - fontSize * 1.45)}
                        width={Math.min(imgDims.width - box.x, Math.max(box.width, fontSize * 12))}
                        height={fontSize * 1.4}
                        fill="#052659"
                        fillOpacity={0.92}
                      />
                      <text
                        x={box.x + 6}
                        y={Math.max(fontSize, box.y - fontSize * 0.35)}
                        fill="#FFFFFF"
                        fontSize={fontSize}
                        fontWeight="600"
                      >
                        {det.label} ({Math.round((det.confidence || 0) * 100)}%)
                      </text>
                    </g>
                  );
                })}
            </svg>
          )}
        </div>
      </div>

      {/* Overlay Tag */}
      <div className="absolute bottom-2.5 left-3 px-2.5 py-1 rounded bg-palette-navy/85 border border-palette-sky/40 text-palette-ice text-[11px]">
        {withOverlays && !showOriginalOnly ? 'AI Overlay View' : 'Original Radiograph'} •{' '}
        {imgDims.width}×{imgDims.height}px • {Math.round(zoom * 100)}%
      </div>
    </div>
  );

  return (
    <div ref={containerRef} className="bg-white border border-palette-steel/35 rounded-md p-4 space-y-3 shadow-subtle card-enter">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-palette-steel/25">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(5, Number((z + 0.25).toFixed(2))))}
            className="px-2.5 py-1.5 text-xs rounded border border-palette-steel/40 bg-palette-ice/35 hover:bg-palette-ice text-palette-dark transition-all hover:scale-105"
            title="Zoom In"
          >
            <FontAwesomeIcon icon={faSearchPlus} />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.25).toFixed(2))))}
            className="px-2.5 py-1.5 text-xs rounded border border-palette-steel/40 bg-palette-ice/35 hover:bg-palette-ice text-palette-dark transition-all hover:scale-105"
            title="Zoom Out"
          >
            <FontAwesomeIcon icon={faSearchMinus} />
          </button>
          <button
            type="button"
            onClick={fitToScreen}
            className="px-2.5 py-1.5 text-xs rounded border border-palette-steel/40 bg-palette-ice/35 hover:bg-palette-ice text-palette-dark inline-flex items-center gap-1.5 transition-all hover:scale-105"
          >
            <FontAwesomeIcon icon={faCompressArrowsAlt} />
            <span>Fit</span>
          </button>
          <button
            type="button"
            onClick={resetView}
            className="px-2.5 py-1.5 text-xs rounded border border-palette-steel/40 bg-palette-ice/35 hover:bg-palette-ice text-palette-dark inline-flex items-center gap-1.5 transition-all hover:scale-105"
          >
            <FontAwesomeIcon icon={faRedo} />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="px-2.5 py-1.5 text-xs rounded border border-palette-steel/40 bg-palette-ice/35 hover:bg-palette-ice text-palette-dark inline-flex items-center gap-1.5 transition-all hover:scale-105"
          >
            <FontAwesomeIcon icon={faExpand} />
            <span>Fullscreen</span>
          </button>
        </div>

        {/* Layer Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowOriginalOnly((v) => !v)}
            className={`px-2.5 py-1.5 text-xs rounded border inline-flex items-center gap-1.5 transition-all ${
              showOriginalOnly
                ? 'bg-palette-navy text-white border-palette-navy'
                : 'bg-white text-palette-dark border-palette-steel/40 hover:bg-palette-ice/35'
            }`}
          >
            <FontAwesomeIcon icon={faEye} />
            <span>Original Only</span>
          </button>
          <button
            type="button"
            onClick={() => setCompareSideBySide((v) => !v)}
            className={`px-2.5 py-1.5 text-xs rounded border inline-flex items-center gap-1.5 transition-all ${
              compareSideBySide
                ? 'bg-palette-navy text-white border-palette-navy'
                : 'bg-white text-palette-dark border-palette-steel/40 hover:bg-palette-ice/35'
            }`}
          >
            <FontAwesomeIcon icon={faColumns} />
            <span>Compare</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowOriginalOnly(false);
              setShowDetections((v) => !v);
            }}
            className={`px-2.5 py-1.5 text-xs rounded border inline-flex items-center gap-1.5 transition-all ${
              showDetections && !showOriginalOnly
                ? 'bg-palette-ice text-palette-dark border-palette-sky font-bold'
                : 'bg-white text-palette-steel border-palette-steel/35'
            }`}
          >
            <FontAwesomeIcon icon={faLayerGroup} />
            <span>Detections</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowOriginalOnly(false);
              setShowSegmentation((v) => !v);
            }}
            className={`px-2.5 py-1.5 text-xs rounded border inline-flex items-center gap-1.5 transition-all ${
              showSegmentation && !showOriginalOnly
                ? 'bg-palette-ice text-palette-dark border-palette-sky font-bold'
                : 'bg-white text-palette-steel border-palette-steel/35'
            }`}
          >
            <FontAwesomeIcon icon={faDrawPolygon} />
            <span>Segmentation</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowOriginalOnly(false);
              setShowHeatmap((v) => !v);
            }}
            className={`px-2.5 py-1.5 text-xs rounded border inline-flex items-center gap-1.5 transition-all ${
              showHeatmap && !showOriginalOnly
                ? 'bg-palette-ice text-palette-dark border-palette-sky font-bold'
                : 'bg-white text-palette-steel border-palette-steel/35'
            }`}
          >
            <FontAwesomeIcon icon={faFire} />
            <span>Grad-CAM</span>
          </button>
        </div>
      </div>

      {/* Opacity Sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-palette-ice/35 p-3 rounded-md border border-palette-steel/30">
        <label className="flex items-center justify-between gap-3">
          <span className="font-bold text-palette-dark whitespace-nowrap">
            Segmentation Opacity ({Math.round(segOpacity * 100)}%)
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={segOpacity}
            onChange={(e) => setSegOpacity(Number(e.target.value))}
            className="w-full accent-palette-navy"
          />
        </label>
        <label className="flex items-center justify-between gap-3">
          <span className="font-bold text-palette-dark whitespace-nowrap">
            Grad-CAM Opacity ({Math.round(heatmapOpacity * 100)}%)
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={heatmapOpacity}
            onChange={(e) => setHeatmapOpacity(Number(e.target.value))}
            className="w-full accent-palette-navy"
          />
        </label>
      </div>

      {/* Viewport(s) */}
      {compareSideBySide ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {renderViewport(false)}
          {renderViewport(true)}
        </div>
      ) : (
        renderViewport(true)
      )}
    </div>
  );
}
