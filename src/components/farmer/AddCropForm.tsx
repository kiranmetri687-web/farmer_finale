import React, { useState, useRef } from 'react';
import { Profile, Crop } from '../../types';
import { dbService } from '../../lib/supabase';
import { Camera, Upload, CheckCircle, AlertCircle, Sparkles } from 'lucide-react';

interface AddCropFormProps {
  profile: Profile;
  onCropAdded: () => void;
}

export function AddCropForm({ profile, onCropAdded }: AddCropFormProps) {
  const [cropName, setCropName] = useState('');
  const [quantityKg, setQuantityKg] = useState('');
  const [pricePerKg, setPricePerKg] = useState('');
  const [discountPercent, setDiscountPercent] = useState('0');
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  
  // Webcam state
  const [showWebcam, setShowWebcam] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const startWebcam = async () => {
    setShowWebcam(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Could not access camera. Please use file upload or capture attribute.');
      setShowWebcam(false);
    }
  };

  const captureWebcam = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], `crop-${Date.now()}.jpg`, { type: 'image/jpeg' });
            setSelectedFile(file);
            setPreviewUrl(URL.createObjectURL(file));
            stopWebcam();
          }
        }, 'image/jpeg', 0.85);
      }
    }
  };

  const stopWebcam = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
    setShowWebcam(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cropName || !quantityKg || !pricePerKg) {
      setErrorMsg('Please fill in all required crop details.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      let photoUrl = 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=600&auto=format&fit=crop&q=60';
      if (selectedFile) {
        photoUrl = await dbService.uploadCropPhoto(selectedFile);
      }

      const newCrop: Omit<Crop, 'id' | 'created_at'> = {
        farmer_id: profile.id,
        crop_name: cropName,
        photo_url: photoUrl,
        quantity_kg: parseFloat(quantityKg),
        price_per_kg: parseFloat(pricePerKg),
        discount_percent: parseFloat(discountPercent || '0')
      };

      await dbService.addCrop(newCrop);
      setSuccessMsg('Crop listed successfully!');
      setCropName('');
      setQuantityKg('');
      setPricePerKg('');
      setDiscountPercent('0');
      setSelectedFile(null);
      setPreviewUrl('');
      onCropAdded();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to list crop');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-emerald-600" />
          Add Crop to Marketplace
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Publish fresh produce details and set your price for local buyers.
        </p>
      </div>

      {successMsg && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          {errorMsg}
        </div>
      )}

      {showWebcam ? (
        <div className="mb-6 p-4 bg-slate-900 rounded-xl text-center">
          <video ref={videoRef} autoPlay playsInline className="w-full max-h-80 object-cover rounded-lg mb-3" />
          <canvas ref={canvasRef} className="hidden" />
          <div className="flex gap-2 justify-center">
            <button
              type="button"
              onClick={captureWebcam}
              className="px-4 py-2 bg-emerald-600 text-white font-medium text-xs rounded-lg hover:bg-emerald-700 transition-colors"
            >
              Capture Photo
            </button>
            <button
              type="button"
              onClick={stopWebcam}
              className="px-4 py-2 bg-slate-700 text-white font-medium text-xs rounded-lg hover:bg-slate-600 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Crop Name *</label>
          <input
            type="text"
            placeholder="e.g. Fresh Organic Tomatoes / Lokwan Wheat"
            value={cropName}
            onChange={(e) => setCropName(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Quantity (Kg) *</label>
            <input
              type="number"
              step="0.1"
              placeholder="100"
              value={quantityKg}
              onChange={(e) => setQuantityKg(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Price per Kg (₹) *</label>
            <input
              type="number"
              step="0.5"
              placeholder="35"
              value={pricePerKg}
              onChange={(e) => setPricePerKg(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Discount (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              placeholder="0"
              value={discountPercent}
              onChange={(e) => setDiscountPercent(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Photo capture options */}
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-2">Crop Photo</label>
          <div className="flex flex-col sm:flex-row gap-3 items-center">
            {previewUrl ? (
              <div className="relative w-24 h-24 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                <img src={previewUrl} alt="Crop preview" className="w-full h-full object-cover" />
              </div>
            ) : (
              <div className="w-24 h-24 bg-slate-100 rounded-xl border border-dashed border-slate-300 flex items-center justify-center text-slate-400 text-xs text-center p-2">
                No photo selected
              </div>
            )}

            <div className="flex flex-col gap-2 w-full">
              {/* Native camera capture for mobile / environment */}
              <label className="flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-medium text-xs rounded-xl border border-emerald-200 cursor-pointer transition-colors">
                <Camera className="w-4 h-4 text-emerald-700" />
                <span>Take Live Photo (Camera)</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {/* Webcam snapshot button */}
              <button
                type="button"
                onClick={startWebcam}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-xs rounded-xl transition-colors"
              >
                <Camera className="w-4 h-4 text-slate-600" />
                <span>Open Webcam Snapshot</span>
              </button>

              {/* File upload button */}
              <label className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-medium text-xs rounded-xl cursor-pointer transition-colors">
                <Upload className="w-4 h-4 text-slate-600" />
                <span>Upload from Device</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl transition-colors shadow-md shadow-emerald-600/20 disabled:opacity-50 cursor-pointer"
        >
          {loading ? 'Publishing Crop...' : 'Publish Crop Listing'}
        </button>
      </form>
    </div>
  );
}
