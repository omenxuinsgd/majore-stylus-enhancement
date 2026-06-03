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
  const [strokeWidth, setStrokeWidth] = useState(2.5);
  const [history, setHistory] = useState<string[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);

  // Inisialisasi Signature Pad dengan konfigurasi untuk stylus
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

    // Konfigurasi untuk stylus bermasalah
    const signaturePad = new SignaturePad(canvas, {
      backgroundColor: "rgb(255, 255, 255)",
      penColor: penColor,
      minWidth: strokeWidth * 0.5,
      maxWidth: strokeWidth,
      velocityFilterWeight: 0.7, // Kunci utama untuk smoothing stylus
      throttle: 16, // 60fps
    });

    signaturePadRef.current = signaturePad;

    return () => {
      signaturePad.off();
    };
  }, []);

  // Update warna pena
  useEffect(() => {
    if (signaturePadRef.current) {
      signaturePadRef.current.penColor = penColor;
    }
  }, [penColor]);

  // Update ketebalan pena
  useEffect(() => {
    if (signaturePadRef.current) {
      signaturePadRef.current.minWidth = strokeWidth * 0.5;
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
  }, []);

  const handleEnd = useCallback(() => {
    setIsDrawing(false);
    saveToHistory();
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
          onTouchStart={() => signaturePadRef.current?.onBegin()}
          onTouchMove={() => signaturePadRef.current?._drawing && signaturePadRef.current._strokeUpdate()}
          onTouchEnd={() => signaturePadRef.current?.onEnd()}
        />
      </div>

      {/* Kontrol Sederhana */}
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
              min="1"
              max="5"
              step="0.5"
              value={strokeWidth}
              onChange={(e) => setStrokeWidth(parseFloat(e.target.value))}
              className="w-32 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              style={{
                WebkitAppearance: "none",
                background: "#e5e7eb",
                borderRadius: "5px",
                height: "4px",
              }}
            />
            <span className="text-xs text-gray-500">{strokeWidth}px</span>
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

      {/* Status Drawing */}
      {isDrawing && (
        <p className="text-sm text-blue-500 animate-pulse">
          ✍️ Sedang menulis signature...
        </p>
      )}
    </div>
  );
}