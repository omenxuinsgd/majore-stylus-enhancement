"use client";

import { useEffect, useRef, useState, useCallback } from "react";
// @ts-ignore - signature_pad tidak memiliki type definitions
import SignaturePad from "signature_pad";

interface SignatureCanvasProps {
  onSave?: (dataUrl: string) => void;
  penColor?: string;
}

export function SignatureCanvas({ onSave, penColor = "#000000" }: SignatureCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signaturePadRef = useRef<any>(null);
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [history, setHistory] = useState<string[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [smoothingLevel, setSmoothingLevel] = useState(0.95); // Sangat tinggi untuk stylus bermasalah

  // Inisialisasi Signature Pad dengan konfigurasi AGGRESIF untuk stylus
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const parentWidth = canvas.parentElement?.clientWidth || 600;
    
    // Set ukuran canvas yang benar untuk DPI scaling
    const ratio = Math.max(window.devicePixelRatio || 1, 2);
    canvas.width = parentWidth * ratio;
    canvas.height = 300 * ratio;
    canvas.style.width = `${parentWidth}px`;
    canvas.style.height = `300px`;

    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.scale(ratio, ratio);
    }

    // === KONFIGURASI KHUSUS STYLUS BERMASALAH ===
    const signaturePad = new SignaturePad(canvas, {
      backgroundColor: "rgb(255, 255, 255)",
      penColor: penColor,
      minWidth: strokeWidth * 0.8,  // Lebih tebal untuk menutupi putusan
      maxWidth: strokeWidth,
      velocityFilterWeight: smoothingLevel, // 0.95 = smoothing sangat kuat
      throttle: 32, // Lebih lambat = lebih stabil
      dotSize: 3.5, // Ukuran titik untuk click/tekanan ringan
    });

    signaturePadRef.current = signaturePad;

    // Event listener untuk debugging
    const handleTouchMove = (e: TouchEvent) => {
      if (signaturePadRef.current?._drawing) {
        const touch = e.touches[0];
        console.log(`Touch at: ${touch.clientX}, ${touch.clientY}`);
      }
    };
    
    canvas.addEventListener('touchmove', handleTouchMove);

    return () => {
      signaturePad.off();
      canvas.removeEventListener('touchmove', handleTouchMove);
    };
  }, []);

  // Update parameter saat smoothing level berubah
  useEffect(() => {
    if (signaturePadRef.current) {
      signaturePadRef.current.velocityFilterWeight = smoothingLevel;
    }
  }, [smoothingLevel]);

  // Update warna pena
  useEffect(() => {
    if (signaturePadRef.current) {
      signaturePadRef.current.penColor = penColor;
    }
  }, [penColor]);

  // Update ketebalan pena
  useEffect(() => {
    if (signaturePadRef.current) {
      signaturePadRef.current.minWidth = strokeWidth * 0.8;
      signaturePadRef.current.maxWidth = strokeWidth;
    }
  }, [strokeWidth]);

  const saveToHistory = useCallback(() => {
    if (signaturePadRef.current && !signaturePadRef.current.isEmpty()) {
      const dataUrl = signaturePadRef.current.toDataURL();
      setHistory(prev => [...prev, dataUrl]);
    }
  }, []);

  const handleBegin = useCallback(() => {
    setIsDrawing(true);
    console.log("Drawing started");
  }, []);

  const handleEnd = useCallback(() => {
    setIsDrawing(false);
    saveToHistory();
    console.log("Drawing ended");
  }, [saveToHistory]);

  const clearCanvas = useCallback(() => {
    if (signaturePadRef.current) {
      signaturePadRef.current.clear();
      setHistory([]);
    }
  }, []);

  const undo = useCallback(() => {
    if (history.length === 0) {
      clearCanvas();
      return;
    }
    
    const prevState = history[history.length - 1];
    const img = new Image();
    img.src = prevState;
    img.onload = () => {
      if (!canvasRef.current) return;
      const ctx = canvasRef.current.getContext("2d");
      if (!ctx) return;
      
      const canvas = canvasRef.current;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      
      if (signaturePadRef.current) {
        // @ts-ignore - internal property
        signaturePadRef.current._isEmpty = false;
      }
      
      setHistory(prev => prev.slice(0, -1));
    };
  }, [history, clearCanvas]);

  const downloadSignature = useCallback((format: "png" | "jpg" = "png") => {
    if (!signaturePadRef.current || signaturePadRef.current.isEmpty()) {
      alert("Silakan buat signature terlebih dahulu");
      return;
    }

    let dataUrl: string;
    if (format === "jpg") {
      dataUrl = signaturePadRef.current.toDataURL("image/jpeg", 0.9);
    } else {
      dataUrl = signaturePadRef.current.toDataURL("image/png");
    }

    const link = document.createElement("a");
    link.download = `signature.${format}`;
    link.href = dataUrl;
    link.click();

    if (onSave) onSave(dataUrl);
  }, [onSave]);

  return (
    <div className="flex flex-col gap-4">
      {/* Canvas Container */}
      <div 
        className="border-2 border-gray-300 rounded-lg bg-white"
        style={{ touchAction: "none" }}
      >
        <canvas
          ref={canvasRef}
          className="w-full h-[300px] rounded-lg cursor-crosshair"
          style={{ touchAction: "none" }}
          onMouseDown={() => signaturePadRef.current?.onBegin()}
          onMouseMove={() => signaturePadRef.current?._drawing && signaturePadRef.current._strokeUpdate()}
          onMouseUp={() => signaturePadRef.current?.onEnd()}
          onTouchStart={(e) => {
            e.preventDefault();
            signaturePadRef.current?.onBegin();
          }}
          onTouchMove={(e) => {
            e.preventDefault();
            if (signaturePadRef.current?._drawing) {
              signaturePadRef.current._strokeUpdate();
            }
          }}
          onTouchEnd={(e) => {
            e.preventDefault();
            signaturePadRef.current?.onEnd();
          }}
        />
      </div>

      {/* Kontrol dengan Smoothing Level */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* Warna Pena */}
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Warna:</label>
            <input
              type="color"
              value={penColor}
              onChange={(e) => {
                if (signaturePadRef.current) {
                  signaturePadRef.current.penColor = e.target.value;
                }
              }}
              className="w-8 h-8 rounded border cursor-pointer"
            />
          </div>

          {/* Ketebalan */}
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Tebal:</label>
            <input
              type="range"
              min="2"
              max="8"
              step="0.5"
              value={strokeWidth}
              onChange={(e) => setStrokeWidth(parseFloat(e.target.value))}
              className="w-32"
              style={{
                WebkitAppearance: "none",
                background: "#e5e7eb",
                borderRadius: "5px",
                height: "4px",
              }}
            />
            <span className="text-xs text-gray-500">{strokeWidth}px</span>
          </div>

          {/* Smoothing Level - KUNCI UTAMA */}
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Smoothing:</label>
            <input
              type="range"
              min="0.5"
              max="0.98"
              step="0.01"
              value={smoothingLevel}
              onChange={(e) => setSmoothingLevel(parseFloat(e.target.value))}
              className="w-32"
              style={{
                WebkitAppearance: "none",
                background: "#e5e7eb",
                borderRadius: "5px",
                height: "4px",
              }}
            />
            <span className="text-xs text-gray-500">{Math.round(smoothingLevel * 100)}%</span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={undo}
            className="px-3 py-1.5 text-sm bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors"
          >
            ↩ Undo
          </button>
          <button
            onClick={clearCanvas}
            className="px-3 py-1.5 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
          >
            🗑 Clear
          </button>
          <button
            onClick={() => downloadSignature("png")}
            className="px-3 py-1.5 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors"
          >
            💾 Download PNG
          </button>
        </div>
      </div>

      {/* Status Drawing & Tips */}
      {isDrawing && (
        <p className="text-sm text-blue-500 animate-pulse">
          ✍️ Sedang menulis signature... (Smoothing: {Math.round(smoothingLevel * 100)}%)
        </p>
      )}

      {/* Tips Khusus untuk Stylus Bermasalah */}
      <div className="mt-2 p-3 bg-orange-50 border border-orange-200 rounded-lg">
        <p className="text-sm text-orange-700">
          ⚠️ <strong>Stylus putus-putus?</strong> Coba:
        </p>
        <ul className="text-xs text-orange-600 mt-1 list-disc list-inside">
          <li>Atur <strong>Smoothing ke 90-95%</strong> (slider di atas)</li>
          <li>Gunakan <strong>tekanan yang konsisten</strong> (tidak terlalu keras, tidak terlalu ringan)</li>
          <li>Jika masih putus, <strong>gambar sedikit lebih lambat</strong></li>
          <li>Stylus <strong>ujung cakram (disc tip)</strong> lebih baik dari ujung karet biasa</li>
        </ul>
      </div>
    </div>
  );
}