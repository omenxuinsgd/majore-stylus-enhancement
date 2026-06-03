
"use client";

import { useState } from "react";
import { SignatureCanvas } from "@/components/SignatureCanvas";

export default function Home() {
  const [savedSignature, setSavedSignature] = useState<string | null>(null);

  return (
    <main className="min-h-screen bg-gray-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Majore Digital Signature
          </h1>
          <p className="text-gray-600">
            Buat signature digital langsung di browser Anda
          </p>
          <div className="mt-2 p-2 bg-yellow-100 text-yellow-800 text-sm rounded inline-block">
            💡 Optimasi untuk Stylus: Gunakan tekanan stabil untuk hasil terbaik
          </div>
        </div>

        {/* Signature Area */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4">Signature Pad</h2>
          <SignatureCanvas onSave={setSavedSignature} penColor="#1a1a1a" />
        </div>

        {/* Preview */}
        {savedSignature && (
          <div className="mt-6 bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold mb-4">Preview Signature</h2>
            <div className="border rounded-lg p-4 bg-gray-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={savedSignature} alt="Signature" className="max-h-32 mx-auto" />
            </div>
          </div>
        )}

        {/* Tips untuk stylus */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-800 mb-2">
            📌 Tips untuk Stylus di LattePanda
          </h3>
          <ul className="text-sm text-blue-700 space-y-1 list-disc list-inside">
            <li>Parameter <strong>velocityFilterWeight: 0.7</strong> sudah diatur untuk smoothing stylus</li>
            <li>Jika garis masih putus, coba gambar sedikit lebih lambat dan stabil</li>
            <li>Gunakan stylus ujung cakram (disc tip) untuk hasil optimal</li>
            <li>Tekan stylus dengan konsisten, jangan terlalu ringan</li>
          </ul>
        </div>
      </div>
    </main>
  );
}