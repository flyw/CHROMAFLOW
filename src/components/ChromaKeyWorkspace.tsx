import React, { useState, useRef, useEffect } from 'react';
import { 
  Video, 
  Image as ImageIcon, 
  Sliders, 
  Play, 
  Pause, 
  RotateCcw, 
  Upload, 
  Check, 
  Info, 
  Pipette, 
  Film, 
  Sparkles, 
  Volume2, 
  VolumeX, 
  Settings, 
  Laptop, 
  TrendingUp, 
  Cpu, 
  X, 
  HelpCircle,
  FileVideo,
  Smartphone,
  Tv,
  Camera,
  Square
} from 'lucide-react';
import { KeySettings, BackgroundPreset, RenderingStats, KeyMode } from '../types';
import { renderCosmicVoyager, renderKineticNebula, renderPixelHero, drawGreenScreenBackground } from '../utils/simulators';
import { BACKGROUND_PRESETS } from '../data/backgrounds';

export default function ChromaKeyWorkspace() {
  // Video Source states
  const [videoSourceType, setVideoSourceType] = useState<'simulated' | 'uploaded'>('simulated');
  const [selectedSimId, setSelectedSimId] = useState<string>('voyager');
  
  // Background states
  const [selectedBgId, setSelectedBgId] = useState<string>('cyberpunk');
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [customBgName, setCustomBgName] = useState<string | null>(null);

  // Custom uploaded video states
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | null>(null);
  const [uploadedVideoName, setUploadedVideoName] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [videoCurrentTime, setVideoCurrentTime] = useState<number>(0);

  // Chroma Key Settings
  const [keySettings, setKeySettings] = useState<KeySettings>({
    mode: 'green',
    tolerance: 35,
    softness: 20,
    spill: 45,
    customColor: { r: 0, g: 255, b: 0 }
  });

  // UI Control states
  const [resolutionProfile, setResolutionProfile] = useState<'performance' | 'balanced' | 'quality'>('balanced');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('9:16');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [isColorPickActive, setIsColorPickActive] = useState<boolean>(false);
  const [showHowTo, setShowHowTo] = useState<boolean>(false);
  const [copiedSuccess, setCopiedSuccess] = useState<boolean>(false);

  // Video recording states & refs
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Performance Stats
  const [stats, setStats] = useState<RenderingStats>({
    fps: 0,
    width: 480,
    height: 854,
    latencyMs: 0
  });

  // References
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mainCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCtxRef = useRef<CanvasRenderingContext2D | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const bgImageCache = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);

  // Animation Loop handlers
  const requestRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());
  const fpsWindowRef = useRef<number[]>([]);
  const [isBgImageLoaded, setIsBgImageLoaded] = useState<boolean>(false);

  // Get resolution settings
  const getCanvasDimensions = () => {
    if (aspectRatio === '9:16') {
      switch (resolutionProfile) {
        case 'performance': return { w: 360, h: 640 };
        case 'quality': return { w: 720, h: 1280 };
        case 'balanced':
        default: return { w: 480, h: 854 };
      }
    } else {
      switch (resolutionProfile) {
        case 'performance': return { w: 640, h: 360 };
        case 'quality': return { w: 1280, h: 720 };
        case 'balanced':
        default: return { w: 854, h: 480 };
      }
    }
  };

  const { w: canvasWidth, h: canvasHeight } = getCanvasDimensions();

  // Find active background preset
  const activeBgPreset = BACKGROUND_PRESETS.find(p => p.id === selectedBgId) || {
    id: 'custom',
    name: 'Custom Background',
    url: customBgUrl || '',
    isColor: false,
    type: 'Custom'
  };

  // Sync background image cash loader
  useEffect(() => {
    if (activeBgPreset.isColor) {
      bgImageCache.current = null;
      setIsBgImageLoaded(true);
      return;
    }

    if (!activeBgPreset.url) {
      bgImageCache.current = null;
      setIsBgImageLoaded(false);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = activeBgPreset.url;
    setIsBgImageLoaded(false);

    img.onload = () => {
      bgImageCache.current = img;
      setIsBgImageLoaded(true);
    };
    img.onerror = () => {
      console.error("Error loading background image:", activeBgPreset.url);
      bgImageCache.current = null;
      setIsBgImageLoaded(false);
    };
  }, [selectedBgId, customBgUrl]);

  // Sync offscreen canvases size on profile changes
  useEffect(() => {
    const canvasMain = canvasRef.current;
    if (canvasMain) {
      canvasMain.width = canvasWidth;
      canvasMain.height = canvasHeight;
      mainCtxRef.current = canvasMain.getContext('2d');
    }

    // Set up offscreen buffer
    const offscreen = document.createElement('canvas');
    offscreen.width = canvasWidth;
    offscreen.height = canvasHeight;
    offscreenCanvasRef.current = offscreen;
    offscreenCtxRef.current = offscreen.getContext('2d', { willReadFrequently: true });
  }, [resolutionProfile, canvasWidth, canvasHeight]);

  // Video Element play/pause synchronization
  useEffect(() => {
    const video = videoRef.current;
    if (!video || videoSourceType === 'simulated') return;

    if (isPlaying) {
      video.play().catch(err => {
        console.warn("Autoplay prevention or stream error:", err);
        setIsPlaying(false);
      });
    } else {
      video.pause();
    }
  }, [isPlaying, videoSourceType, uploadedVideoUrl]);

  // Mute sync
  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.muted = isMuted;
    }
  }, [isMuted]);

  // Real-time Canvas Rendering engine
  const renderFrame = () => {
    const canvasMain = canvasRef.current;
    const ctxMain = mainCtxRef.current;
    const canvasOff = offscreenCanvasRef.current;
    const ctxOff = offscreenCtxRef.current;

    if (!canvasMain || !ctxMain || !canvasOff || !ctxOff) return;

    const w = canvasMain.width;
    const h = canvasMain.height;

    // 1. Draw source (Simulated animation OR hardware video decoder) to offscreen canvas
    if (videoSourceType === 'simulated') {
      const now = performance.now();
      if (selectedSimId === 'voyager') {
        renderCosmicVoyager(ctxOff, w, h, now);
      } else if (selectedSimId === 'nebula') {
        renderKineticNebula(ctxOff, w, h, now);
      } else if (selectedSimId === 'pixel') {
        renderPixelHero(ctxOff, w, h, now);
      }
    } else {
      const video = videoRef.current;
      if (video && video.readyState >= 2) {
        ctxOff.drawImage(video, 0, 0, w, h);
        
        // Sync custom video timeline
        setVideoCurrentTime(video.currentTime);
        if (video.duration) setVideoDuration(video.duration);
      } else {
        // Draw standby screen
        ctxOff.fillStyle = '#0f172a';
        ctxOff.fillRect(0, 0, w, h);
        
        ctxOff.strokeStyle = '#334155';
        ctxOff.lineWidth = 1;
        const grid = 30;
        for (let x = 0; x < w; x += grid) {
          ctxOff.beginPath();
          ctxOff.moveTo(x, 0);
          ctxOff.lineTo(x, h);
          ctxOff.stroke();
        }
        for (let y = 0; y < h; y += grid) {
          ctxOff.beginPath();
          ctxOff.moveTo(0, y);
          ctxOff.lineTo(w, y);
          ctxOff.stroke();
        }

        ctxOff.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctxOff.font = '14px monospace';
        ctxOff.textAlign = 'center';
        ctxOff.fillText('WAITING FOR HARDWARE COMPOSITE DECODER...', w / 2, h / 2);
      }
    }

    // 2. Fetch the pixel cluster
    const imgData = ctxOff.getImageData(0, 0, w, h);
    const data = imgData.data;
    const len = data.length;

    // 3. Process chroma key arithmetic
    const { mode, tolerance, softness, spill, customColor } = keySettings;

    for (let i = 0; i < len; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      let alpha = 255;

      if (mode === 'green') {
        const t = tolerance / 100;
        const s = softness / 100;

        // Specialized green-difference vector
        const greenDist = (g - Math.max(r, b)) / 255;
        const minLimit = t - (s / 2);
        const maxLimit = t + (s / 2);

        if (greenDist > maxLimit) {
          alpha = 0;
        } else if (greenDist < minLimit) {
          alpha = 255;
        } else {
          const factor = (greenDist - minLimit) / (maxLimit - minLimit || 0.001);
          alpha = Math.round((1.0 - factor) * 255);
        }

        // Green spill color-fringe protection
        if (alpha < 255) {
          const supFactor = spill / 100;
          const avg = (r + b) / 2;
          if (g > avg) {
            data[i + 1] = Math.round(g - (g - avg) * supFactor);
          }
        }
      } else if (mode === 'blue') {
        const t = tolerance / 100;
        const s = softness / 100;

        // Specialized blue-difference vector
        const blueDist = (b - Math.max(r, g)) / 255;
        const minLimit = t - (s / 2);
        const maxLimit = t + (s / 2);

        if (blueDist > maxLimit) {
          alpha = 0;
        } else if (blueDist < minLimit) {
          alpha = 255;
        } else {
          const factor = (blueDist - minLimit) / (maxLimit - minLimit || 0.001);
          alpha = Math.round((1.0 - factor) * 255);
        }

        // Blue spill protection
        if (alpha < 255) {
          const supFactor = spill / 100;
          const avg = (r + g) / 2;
          if (b > avg) {
            data[i + 2] = Math.round(b - (b - avg) * supFactor);
          }
        }
      } else {
        // Custom key color picker
        const tNorm = tolerance / 100;
        const sNorm = softness / 100;

        // RGB Euclidean Vector Distance calculation
        const dr = r - customColor.r;
        const dg = g - customColor.g;
        const db = b - customColor.b;
        const dist = Math.sqrt(dr*dr + dg*dg + db*db) / 442; // Normalized (0.0 to 1.0)

        const minLimit = tNorm;
        const maxLimit = tNorm + sNorm;

        if (dist < minLimit) {
          alpha = 0;
        } else if (dist > maxLimit) {
          alpha = 255;
        } else {
          const factor = (dist - minLimit) / (sNorm || 0.001);
          alpha = Math.round(factor * 255);
        }

        // Custom spill protection
        if (alpha < 255) {
          const supFactor = spill / 100;
          const factor = alpha / 255;
          // Interpolate closer to gray
          const targetR = r - (r - customColor.r) * supFactor * (1 - factor);
          const targetG = g - (g - customColor.g) * supFactor * (1 - factor);
          const targetB = b - (b - customColor.b) * supFactor * (1 - factor);

          data[i] = Math.max(0, Math.min(255, Math.round(targetR)));
          data[i + 1] = Math.max(0, Math.min(255, Math.round(targetG)));
          data[i + 2] = Math.max(0, Math.min(255, Math.round(targetB)));
        }
      }

      data[i + 3] = alpha;
    }

    // 4. Fill main canvas background
    if (activeBgPreset.isColor) {
      ctxMain.fillStyle = activeBgPreset.url;
      ctxMain.fillRect(0, 0, w, h);
    } else if (bgImageCache.current && isBgImageLoaded) {
      const bgImg = bgImageCache.current;
      const scale = Math.max(w / bgImg.width, h / bgImg.height);
      const bgW = bgImg.width * scale;
      const bgH = bgImg.height * scale;
      const bgX = (w - bgW) / 2;
      const bgY = (h - bgH) / 2;
      ctxMain.drawImage(bgImg, bgX, bgY, bgW, bgH);
    } else {
      ctxMain.fillStyle = '#1e293b';
      ctxMain.fillRect(0, 0, w, h);
    }

    // 5. Draw the keyed foreground frame back over background
    ctxOff.putImageData(imgData, 0, 0);
    ctxMain.drawImage(canvasOff, 0, 0);
  };

  // Process core frame loop
  const loop = () => {
    const frameStart = performance.now();
    renderFrame();
    const frameEnd = performance.now();
    const processLatency = frameEnd - frameStart;

    const currentNow = performance.now();
    const delta = currentNow - lastTimeRef.current;
    lastTimeRef.current = currentNow;

    if (delta > 0) {
      const currentFps = 1000 / delta;
      
      // Keep sliding window statistics
      fpsWindowRef.current.push(currentFps);
      if (fpsWindowRef.current.length > 30) {
        fpsWindowRef.current.shift();
      }

      // Occasional state pushes to minimize re-renders
      if (Math.random() < 0.15) {
        const avgFps = fpsWindowRef.current.reduce((a, b) => a + b, 0) / fpsWindowRef.current.length;
        setStats({
          fps: Math.round(avgFps),
          width: canvasWidth,
          height: canvasHeight,
          latencyMs: Number(processLatency.toFixed(1))
        });
      }
    }

    if (isPlaying) {
      requestRef.current = requestAnimationFrame(loop);
    }
  };

  // Control loop state
  useEffect(() => {
    if (isPlaying) {
      requestRef.current = requestAnimationFrame(loop);
    } else {
      // Force single frame render on pause to capture initial setup
      renderFrame();
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    }

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isPlaying, videoSourceType, selectedSimId, selectedBgId, customBgUrl, keySettings, isBgImageLoaded, resolutionProfile, aspectRatio]);

  // Save current frame as image file
  const downloadSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `chromaflow_${aspectRatio === '9:16' ? '9-16_portrait' : '16-9_landscape'}_snapshot.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Live render stream recorder
  const startRecording = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    chunksRef.current = [];
    const stream = canvas.captureStream(30);

    let options: MediaRecorderOptions = {};
    const possibleTypes = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
      'video/mp4'
    ];
    for (const type of possibleTypes) {
      if (MediaRecorder.isTypeSupported(type)) {
        options = { mimeType: type };
        break;
      }
    }

    try {
      const recorder = new MediaRecorder(stream, options);
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: options.mimeType || 'video/webm' });
        const ext = options.mimeType?.includes('mp4') ? 'mp4' : 'webm';
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chromaflow_${aspectRatio === '9:16' ? '9-16_portrait' : '16-9_landscape'}_export.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(100); // chunk every 100ms
      setIsRecording(true);
    } catch (err) {
      console.error("Could not activate MediaRecorder pipeline:", err);
    }
  };

  const stopRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
    setIsRecording(false);
  };

  // Handle color pick clicking on canvas
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isColorPickActive) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvasWidth / rect.width;
    const scaleY = canvasHeight / rect.height;

    const x = Math.floor((e.clientX - rect.left) * scaleX);
    const y = Math.floor((e.clientY - rect.top) * scaleY);

    const ctxOff = offscreenCtxRef.current;
    if (!ctxOff) return;

    try {
      const pixel = ctxOff.getImageData(x, y, 1, 1).data;
      setKeySettings(prev => ({
        ...prev,
        mode: 'custom',
        customColor: { r: pixel[0], g: pixel[1], b: pixel[2] }
      }));
      setIsColorPickActive(false);
    } catch (err) {
      console.warn("Could not retrieve pixel. Drawing source may be corrupted or cross-origin blocked:", err);
    }
  };

  // Video File Upload handler
  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    setUploadedVideoUrl(url);
    setUploadedVideoName(file.name);
    setVideoSourceType('uploaded');
    setIsPlaying(true);
  };

  // Background Image Upload handler
  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    setCustomBgUrl(url);
    setCustomBgName(file.name);
    setSelectedBgId('custom');
  };

  // Drag & drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleVideoDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file);
      setUploadedVideoUrl(url);
      setUploadedVideoName(file.name);
      setVideoSourceType('uploaded');
      setIsPlaying(true);
    }
  };

  const handleBgDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setCustomBgUrl(url);
      setCustomBgName(file.name);
      setSelectedBgId('custom');
    }
  };

  // Video Timeline Seeking
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (video) {
      const time = parseFloat(e.target.value);
      video.currentTime = time;
      setVideoCurrentTime(time);
      if (!isPlaying) {
        setTimeout(renderFrame, 50); // slight delay to let hardware sync
      }
    }
  };

  // Cleanup object URLs
  useEffect(() => {
    return () => {
      if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl);
      if (customBgUrl) URL.revokeObjectURL(customBgUrl);
    };
  }, []);

  // Format digital timers
  const formatTime = (timeS: number) => {
    if (isNaN(timeS)) return "00:00";
    const minutes = Math.floor(timeS / 60);
    const seconds = Math.floor(timeS % 60);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col font-sans overflow-hidden" id="chroma_main_app">
      {/* Header */}
      <header className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/50 backdrop-blur-sm z-30 shrink-0" id="app_header">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Film className="w-4 h-4 text-white stroke-[2.5]" />
          </div>
          <span className="text-sm font-bold tracking-tight uppercase">
            CHROMA<span className="text-indigo-400">FLOW</span> PRO
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-slate-400 uppercase">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span>System Ready</span>
          </div>
          
          <button 
            onClick={() => setShowHowTo(!showHowTo)}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs transition-colors flex items-center gap-1.5"
            id="help_btn"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>使用教程</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Layout */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden" id="workspace_container">
        
        {/* Left Controls Panel */}
        <aside className="w-full lg:w-72 border-r border-slate-800 bg-slate-900 p-5 flex flex-col gap-5 overflow-y-auto shrink-0" id="left_sidebar">
          
          {/* Canvas Setup & Export */}
          <div className="border-b border-slate-800/85 pb-4">
            <label className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block mb-2.5">
              Canvas Setup / 比例与导出
            </label>
            
            <div className="space-y-3">
              {/* Aspect Ratio Selector */}
              <div className="flex bg-slate-950 rounded-lg p-0.5 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setAspectRatio('9:16')}
                  className={`flex-1 py-1.5 text-[10px] font-bold rounded-md transition flex items-center justify-center gap-1 ${
                    aspectRatio === '9:16'
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  id="aspect_9_16_btn"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>9:16 竖屏</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAspectRatio('16:9')}
                  className={`flex-1 py-1.5 text-[10px] font-bold rounded-md transition flex items-center justify-center gap-1 ${
                    aspectRatio === '16:9'
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  id="aspect_16_9_btn"
                >
                  <Tv className="w-3.5 h-3.5" />
                  <span>16:9 横屏</span>
                </button>
              </div>

              {/* Action Buttons to save image or record loop */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={downloadSnapshot}
                  className="py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-[11px] font-medium transition-colors flex items-center justify-center gap-1 border border-slate-700/60 cursor-pointer"
                  title="下载当前画布的合成单帧图片"
                  id="save_photo_btn"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>导出图片</span>
                </button>
                
                {isRecording ? (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded text-[11px] font-medium transition-colors flex items-center justify-center gap-1 animate-pulse cursor-pointer"
                    title="点击结束并下载视频"
                    id="stop_record_btn"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>停止并下载</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="py-1.5 bg-indigo-600/25 hover:bg-indigo-600 border border-indigo-500/30 hover:border-indigo-500 text-slate-200 rounded text-[11px] font-medium transition-colors flex items-center justify-center gap-1 cursor-pointer"
                    title="启动对合成画布录制视频剪辑"
                    id="start_record_btn"
                  >
                    <Play className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                    <span>录制视频</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Source Assets Section */}
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-3">
              Source Assets / 载入素材
            </label>
            
            {/* Tab Switched Asset Uploaders */}
            <div className="space-y-4">
              {/* Background Upload Control */}
              <div className="group relative">
                <input
                  type="file"
                  ref={bgFileInputRef}
                  onChange={handleBgUpload}
                  accept="image/*"
                  className="hidden"
                />
                <div 
                  onDragOver={handleDragOver}
                  onDrop={handleBgDrop}
                  onClick={() => bgFileInputRef.current?.click()}
                  className={`w-full h-24 border-2 border-dashed rounded-lg flex flex-col items-center justify-center transition-all cursor-pointer ${
                    selectedBgId === 'custom' && customBgUrl
                      ? 'border-indigo-500 bg-indigo-950/20'
                      : 'border-slate-700 bg-slate-950/50 hover:border-slate-600 hover:bg-slate-900/30'
                  }`}
                  id="bg_uploader_field"
                >
                  <ImageIcon className="w-5 h-5 text-slate-500 mb-1 group-hover:text-indigo-400 transition-colors" />
                  <span className="text-[11px] text-slate-400 font-medium">Upload Background</span>
                  <span className="text-[9px] text-slate-500 block">Drag or Click to Choose</span>
                </div>
                {selectedBgId === 'custom' && customBgUrl && (
                  <div className="mt-1.5 flex items-center justify-between px-1">
                    <span className="text-[10px] text-emerald-400 font-mono italic truncate max-w-[180px]">
                      {customBgName || 'custom_bg.jpg'}
                    </span>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setCustomBgUrl(null);
                        setCustomBgName(null);
                        setSelectedBgId('cyberpunk');
                      }}
                      className="text-slate-500 hover:text-rose-400 transition-colors"
                      title="清除自定义背景"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Video Upload Control */}
              <div className="group relative">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleVideoUpload}
                  accept="video/*"
                  className="hidden"
                />
                <div 
                  onDragOver={handleDragOver}
                  onDrop={handleVideoDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-full h-24 border-2 border-dashed rounded-lg flex flex-col items-center justify-center transition-all cursor-pointer ${
                    videoSourceType === 'uploaded' && uploadedVideoUrl
                      ? 'border-indigo-500 bg-indigo-950/20'
                      : 'border-slate-700 bg-slate-950/50 hover:border-slate-600 hover:bg-slate-900/30'
                  }`}
                  id="video_uploader_field"
                >
                  <Video className="w-5 h-5 text-slate-500 mb-1 group-hover:text-indigo-400 transition-colors" />
                  <span className="text-[11px] text-slate-400 font-medium">Upload Green Screen</span>
                  <span className="text-[9px] text-slate-500 block">Drag or Click Green Video</span>
                </div>
                {videoSourceType === 'uploaded' && uploadedVideoUrl && (
                  <div className="mt-1.5 flex items-center justify-between px-1">
                    <span className="text-[10px] text-emerald-400 font-mono italic truncate max-w-[180px]">
                      {uploadedVideoName || 'uploaded_video.mp4'}
                    </span>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setUploadedVideoUrl(null);
                        setUploadedVideoName(null);
                        setVideoSourceType('simulated');
                      }}
                      className="text-slate-500 hover:text-rose-400 transition-colors"
                      title="回到模拟流"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Video preset chooser for simple offline testing */}
          {videoSourceType === 'simulated' && (
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">
                Simulated Key Stream / 模拟粒子源
              </label>
              <div className="space-y-1.5">
                {[
                  { id: 'voyager', name: '宇宙探索者', desc: '雷达圆与发光能量主体' },
                  { id: 'nebula', name: '超弦粒子环', desc: '36组渐变透明粒子流' },
                  { id: 'pixel', name: '像素闪避侠', desc: '喷气机器人动态测试' }
                ].map(sim => (
                  <button
                    key={sim.id}
                    onClick={() => setSelectedSimId(sim.id)}
                    className={`w-full text-left p-2 rounded-lg text-xs border transition-colors flex items-center justify-between ${
                      selectedSimId === sim.id 
                        ? 'bg-slate-800 border-slate-700 text-indigo-400' 
                        : 'bg-slate-950/20 border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
                    }`}
                  >
                    <div>
                      <div className="font-bold">{sim.name}</div>
                      <div className="text-[9px] text-slate-500 font-normal">{sim.desc}</div>
                    </div>
                    {selectedSimId === sim.id && <Check className="w-3 h-3 text-indigo-400" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Aesthetics Background Presets Selector */}
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">
              Background Presets / 内置背景
            </label>
            <div className="grid grid-cols-2 gap-1.5 h-36 overflow-y-auto pr-1">
              {BACKGROUND_PRESETS.map((preset) => {
                const isSelected = selectedBgId === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => setSelectedBgId(preset.id)}
                    className={`group rounded-lg border text-left transition-colors relative overflow-hidden h-10 ${
                      isSelected 
                        ? 'border-indigo-500 bg-indigo-950/20' 
                        : 'border-slate-800/80 bg-slate-950/80 hover:border-slate-700'
                    }`}
                  >
                    {preset.isColor ? (
                      <div className="absolute inset-0 opacity-80" style={{ backgroundColor: preset.url }} />
                    ) : (
                      <img 
                        src={preset.url} 
                        className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform" 
                        alt={preset.name}
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <div className="absolute inset-0 bg-slate-950/40" />
                    <span className="absolute bottom-1 left-2 right-2 text-[9px] font-bold text-slate-300 truncate group-hover:text-white">
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Loop Playback Info Panel */}
          <div className="mt-auto pt-4 border-t border-slate-800/60">
            <div className="p-3 bg-slate-950 rounded border border-slate-800">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] uppercase font-bold text-slate-500">Loop Playback</span>
                <div className="w-8 h-4 bg-indigo-600 rounded-full relative">
                  <div className="absolute right-1 top-1 w-2 h-2 bg-white rounded-full"></div>
                </div>
              </div>
              <p className="text-[9px] text-slate-500 leading-tight">
                此客户端合成视频已设为自动无限循环播放，支持实时间隔重载。
              </p>
            </div>
          </div>
        </aside>

        {/* Center Preview Canvas Area */}
        <main className="flex-1 bg-slate-950 p-6 lg:p-8 flex flex-col overflow-y-auto" id="center_preview_area">
          
          {/* Help guide banner */}
          {showHowTo && (
            <div className="mb-6 bg-gradient-to-r from-indigo-950/30 via-slate-900 to-indigo-950/10 border border-indigo-800/40 p-4 rounded-xl relative animate-fade-in" id="how_to_guide">
              <button 
                onClick={() => setShowHowTo(false)}
                className="absolute top-3 right-3 text-slate-400 hover:text-white p-1 hover:bg-white/5 rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
              <h3 className="text-xs font-semibold text-indigo-300 mb-2 flex items-center">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400 mr-2" />
                如何使用 ChromaKey Master 抠除绿幕？
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-[11px] text-slate-300">
                <p>
                  1. <strong>上传视频与背景</strong>：点击左侧面板相应区域，上传需要抠掉绿幕的本地视频和理想的新背景图片。
                </p>
                <p>
                  2. <strong>智能滴管与微调</strong>：如不是纯绿，可点击右侧滴管并在右下自定义颜色块精挑。随后拖拽容差滑块直到边缘完美为止。
                </p>
              </div>
            </div>
          )}

          {/* Main Visualizer screen container */}
          <div className="flex-1 relative rounded-xl overflow-hidden shadow-2xl border border-slate-800 bg-slate-900 group flex items-center justify-center p-2 min-h-[320px]">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              className={`max-h-[520px] max-w-full h-auto rounded-lg shadow-inner select-none transition-all duration-200 ${
                aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-video w-full'
              } ${
                isColorPickActive ? 'cursor-crosshair ring-2 ring-indigo-500 animate-pulse' : 'cursor-default'
              }`}
              id="compositor_canvas"
            />

            {/* Floating Top Left Overlay Status indicator */}
            <div className="absolute top-4 left-4 px-3 py-1.5 bg-black/70 backdrop-blur-md rounded-full text-[10px] font-mono text-indigo-400 border border-indigo-500/20 shadow-lg select-none">
              LIVE COMPOSITING : {stats.fps} FPS
            </div>

            {/* Resolution Selector overlay */}
            <div className="absolute top-4 right-4 bg-transparent" id="res_profile_controls">
              <div className="flex bg-slate-950/80 backdrop-blur-md rounded-lg p-0.5 border border-slate-800 text-[9px] font-mono">
                {(['performance', 'balanced', 'quality'] as const).map((profile) => (
                  <button
                    key={profile}
                    onClick={() => setResolutionProfile(profile)}
                    className={`px-2 py-0.5 rounded transition ${
                      resolutionProfile === profile 
                        ? 'bg-indigo-600 text-white' 
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {profile === 'performance' ? '360p' : profile === 'balanced' ? '480p' : '720p'}
                  </button>
                ))}
              </div>
            </div>

            {/* Eyedropper Tip overlay */}
            {isColorPickActive && (
              <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-[1px] pointer-events-none flex flex-col items-center justify-center text-center p-4">
                <div className="bg-slate-900 border border-indigo-500 p-4 rounded-xl shadow-2xl max-w-xs">
                  <Pipette className="w-7 h-7 text-indigo-400 mx-auto animate-bounce mb-2" />
                  <p className="text-xs font-semibold text-slate-100">滴管像素取色已激活</p>
                  <p className="text-[10px] text-slate-400 mt-1.5">
                    请在上方视频画面内，点击您想要抠掉的绿幕或任意背景色。
                  </p>
                </div>
              </div>
            )}

            {/* Canvas dot-grid background decor */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>
          </div>

          {/* Scrubber and media Transport Controls */}
          <div className="h-20 mt-6 flex items-center justify-between px-2 text-slate-300" id="media_transport_section">
            <div className="flex items-center gap-4">
              {/* Play Pause */}
              <button 
                onClick={() => setIsPlaying(!isPlaying)}
                className="w-10 h-10 bg-white text-slate-950 rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-lg cursor-pointer shrink-0"
                title={isPlaying ? "暂停" : "播放"}
                id="play_toggle_btn"
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current text-slate-950" /> : <Play className="w-4 h-4 fill-current text-slate-950" />}
              </button>

              {/* Reset Frame */}
              {videoSourceType === 'uploaded' && (
                <button
                  onClick={() => {
                    const video = videoRef.current;
                    if (video) {
                      video.currentTime = 0;
                      setVideoCurrentTime(0);
                      renderFrame();
                    }
                  }}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                  title="重置到第一帧"
                  id="rewind_btn"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              )}

              {/* Mute button */}
              {videoSourceType === 'uploaded' && (
                <button
                  onClick={() => setIsMuted(!isMuted)}
                  className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                  title={isMuted ? "取消静音" : "静音"}
                  id="mute_toggle_btn"
                >
                  {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
              )}
            </div>

            {/* Seek Bar */}
            {videoSourceType === 'uploaded' && uploadedVideoUrl ? (
              <div className="flex-1 mx-8 flex items-center space-x-3">
                <span className="font-mono text-[10px] text-slate-400 w-10 text-right">{formatTime(videoCurrentTime)}</span>
                <input
                  type="range"
                  min="0"
                  max={videoDuration || 100}
                  step="0.05"
                  value={videoCurrentTime}
                  onChange={handleSeek}
                  className="flex-1 accent-indigo-500 h-1 bg-slate-800 rounded-full cursor-pointer appearance-none"
                />
                <span className="font-mono text-[10px] text-slate-400 w-10 text-left">{formatTime(videoDuration)}</span>
              </div>
            ) : (
              <div className="flex-1 mx-8 text-center text-xs text-slate-500 font-mono italic">
                内置粒子动画程序实时渲染中 ─ 免时间轴拖拽
              </div>
            )}

            {/* Video current preset display */}
            <div className="text-xs font-mono text-slate-400 hidden sm:block shrink-0">
              {videoSourceType === 'simulated' ? 'PROCEDURAL LOP' : 'MP4 HARDWARE'}
            </div>
          </div>
        </main>

        {/* Right Sidebar - Fine Tuning and Layers */}
        <aside className="w-full lg:w-64 border-l border-slate-800 bg-slate-900 p-5 flex flex-col gap-6 overflow-y-auto shrink-0" id="right_sidebar">
          
          {/* Section: Chroma Precision settings */}
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-4">
              Chroma Settings / 键控微调
            </label>
            
            <div className="space-y-4">
              {/* Type Select buttons */}
              <div className="flex bg-slate-950 rounded-lg p-0.5 border border-slate-800">
                {(['green', 'blue', 'custom'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setKeySettings(prev => ({ ...prev, mode }))}
                    className={`flex-1 py-1 text-[10px] font-semibold rounded-md transition ${
                      keySettings.mode === mode 
                        ? 'bg-slate-800 text-indigo-400 border border-slate-700/60 shadow-sm' 
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {mode === 'green' ? '绿幕' : mode === 'blue' ? '蓝幕' : '自定义'}
                  </button>
                ))}
              </div>

              {/* Eyedropper and Custom Color container */}
              <div className="flex items-center justify-between gap-1.5 p-2 bg-slate-950 rounded-lg border border-slate-800">
                <div className="flex items-center gap-1.5 overflow-hidden">
                  <div 
                    className="w-5 h-5 rounded-md border border-slate-700 shrink-0"
                    style={{ backgroundColor: keySettings.mode === 'custom' ? `rgb(${keySettings.customColor.r}, ${keySettings.customColor.g}, ${keySettings.customColor.b})` : keySettings.mode === 'green' ? '#00FF00' : '#0000FF' }}
                  />
                  <div className="overflow-hidden">
                    <span className="text-[9px] text-slate-500 block truncate">Selected Key</span>
                    <span className="text-[10px] text-slate-300 font-mono font-bold block truncate">
                      {keySettings.mode === 'custom' ? `RGB(${keySettings.customColor.r},${keySettings.customColor.g},${keySettings.customColor.b})` : keySettings.mode === 'green' ? 'PURE GREEN' : 'PURE BLUE'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setIsColorPickActive(!isColorPickActive)}
                    className={`p-1.5 rounded transition ${
                      isColorPickActive 
                        ? 'bg-indigo-600 text-white animate-pulse' 
                        : 'text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800'
                    }`}
                    title="激活屏幕像素拾色器"
                    id="eyedropper_btn"
                  >
                    <Pipette className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="color"
                    value={`#${[keySettings.customColor.r, keySettings.customColor.g, keySettings.customColor.b].map(x => x.toString(16).padStart(2, '0')).join('')}`}
                    onChange={(e) => {
                      const hex = e.target.value;
                      const r = parseInt(hex.slice(1, 3), 16);
                      const g = parseInt(hex.slice(3, 5), 16);
                      const b = parseInt(hex.slice(5, 7), 16);
                      setKeySettings(prev => ({ ...prev, mode: 'custom', customColor: { r, g, b } }));
                    }}
                    className="w-6 h-6 p-0 outline-none border-none cursor-pointer bg-transparent shrink-0"
                  />
                </div>
              </div>

              {/* Key Tolerance Slider */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] text-slate-300">抠像容差 (Tolerance)</span>
                  <span className="text-xs font-mono text-indigo-400 font-bold">{keySettings.tolerance}%</span>
                </div>
                <input 
                  type="range" 
                  min="0"
                  max="100"
                  value={keySettings.tolerance}
                  onChange={(e) => setKeySettings(prev => ({ ...prev, tolerance: parseInt(e.target.value) }))}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  id="slider_tolerance"
                />
              </div>

              {/* Edge Softness Slider */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] text-slate-300">边缘羽化 (Softness)</span>
                  <span className="text-xs font-mono text-indigo-400 font-bold">{keySettings.softness}%</span>
                </div>
                <input 
                  type="range" 
                  min="1"
                  max="100"
                  value={keySettings.softness}
                  onChange={(e) => setKeySettings(prev => ({ ...prev, softness: parseInt(e.target.value) }))}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  id="slider_softness"
                />
              </div>

              {/* Spill Suppression */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] text-slate-300">溢色消除 (Spill)</span>
                  <span className="text-xs font-mono text-indigo-400 font-bold">{keySettings.spill}%</span>
                </div>
                <input 
                  type="range" 
                  min="0"
                  max="100"
                  value={keySettings.spill}
                  onChange={(e) => setKeySettings(prev => ({ ...prev, spill: parseInt(e.target.value) }))}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                  id="slider_spill"
                />
              </div>
            </div>
          </div>

          {/* Section: Layers Stack */}
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-4">
              Layers Stack / 图层通道
            </label>
            
            <div className="space-y-2">
              {/* Layer 1: Subject */}
              <div className="p-3 bg-indigo-600/10 border border-indigo-500/30 rounded-lg flex items-center gap-3">
                <div className="w-8 h-8 rounded bg-slate-800 flex items-center justify-center text-[9px] font-mono font-bold shrink-0">
                  VID
                </div>
                <div className="flex-1 overflow-hidden">
                  <div className="text-xs text-white font-medium truncate">Subject Overlay</div>
                  <div className="text-[10px] text-indigo-400">Chroma Key Active</div>
                </div>
              </div>

              {/* Layer 2: Background */}
              <div className="p-3 bg-slate-800/50 border border-slate-700 rounded-lg flex items-center gap-3 opacity-80">
                <div className="w-8 h-8 rounded bg-slate-800 flex items-center justify-center text-[9px] font-mono font-bold shrink-0">
                  {activeBgPreset.isColor ? 'RGB' : 'IMG'}
                </div>
                <div className="flex-1 overflow-hidden">
                  <div className="text-xs text-slate-300 font-medium truncate">
                    {activeBgPreset.name}
                  </div>
                  <div className="text-[10px] text-slate-500">Base Layer</div>
                </div>
              </div>
            </div>
          </div>

          {/* Tech Metadata Bottom overlay */}
          <div className="mt-auto">
            <div className="text-[9px] font-mono text-slate-500 leading-relaxed border-t border-slate-850 pt-4">
              RENDER PIPELINE: W3C FRAMEBUFFER
              <br />GPU CANVAS COMPOSITING: YES
              <br />RESOLUTION CAP: {stats.width}x{stats.height}
              <br />COMPUTE LATENCY: {stats.latencyMs} MS
            </div>
          </div>
        </aside>
      </div>

      {/* Hidden baseline video player when custom files upload is mounted */}
      {videoSourceType === 'uploaded' && uploadedVideoUrl && (
        <video
          ref={videoRef}
          src={uploadedVideoUrl}
          loop
          muted={isMuted}
          playsInline
          crossOrigin="anonymous"
          className="hidden"
          onLoadedMetadata={() => {
            const video = videoRef.current;
            if (video) {
              setVideoDuration(video.duration);
              setIsPlaying(true);
            }
          }}
          onEnded={() => {
            const video = videoRef.current;
            if (video) {
              video.currentTime = 0;
              video.play();
            }
          }}
        />
      )}
    </div>
  );
}
