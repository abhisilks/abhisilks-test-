// client/src/pages/TryOnPage.jsx
// Virtual try-on — customer uploads photo, selects saree, sees overlay.
import React, { useState, useRef } from 'react';
import { Camera, Upload, Loader2, ArrowLeft, Sparkles } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import TryOnViewer from '../components/TryOnViewer';
import SizeEstimator from '../components/SizeEstimator';
import API from '../api/axios';

export default function TryOnPage() {
  const [searchParams] = useSearchParams();
  const productImageUrl = searchParams.get('product') || '';
  const productTitle    = searchParams.get('title')   || 'Selected Saree';

  const [photo,     setPhoto]     = useState(null);
  const [preview,   setPreview]   = useState(null);
  const [resultUrl, setResultUrl] = useState(null);
  const [sizeInfo,  setSizeInfo]  = useState(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');
  const inputRef = useRef(null);

  const handleFile = (file) => {
    if (!file) return;
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
    setResultUrl(null);
    setError('');
  };

  const analyze = async () => {
    if (!photo || !productImageUrl) { setError('Please upload your photo and select a saree first.'); return; }
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('photo', photo);
      fd.append('productImageUrl', productImageUrl);
      const { data } = await API.post('/tryon/analyze', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResultUrl(data.resultUrl);
      setSizeInfo(data.sizeInfo);
    } catch (err) {
      setError(err.response?.data?.message || 'Try-on failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-silk-cream">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link to={-1} className="flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-brand-red mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>

        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-2 badge mb-3" style={{ background:'linear-gradient(90deg,#E8272A,#8B2FC9)', color:'white' }}>
            <Sparkles className="w-3.5 h-3.5" /> Virtual Try-On
          </div>
          <h1 className="font-display text-3xl font-black text-charcoal-950">See how it looks on you</h1>
          <p className="text-gray-400 mt-2">Upload your photo to virtually try on <strong>{productTitle}</strong></p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload panel */}
          <div className="bg-white rounded-3xl p-6 shadow-card border border-gray-100 space-y-4">
            <h3 className="font-display font-black text-charcoal-950">Your Photo</h3>
            <div
              onClick={() => inputRef.current?.click()}
              className={`relative h-64 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all hover:border-brand-red hover:bg-red-50 ${preview ? 'border-brand-red bg-red-50' : 'border-gray-200'}`}>
              {preview ? (
                <img src={preview} alt="Your photo" className="w-full h-full object-cover rounded-2xl" />
              ) : (
                <>
                  <Camera className="w-12 h-12 text-gray-300 mb-3" />
                  <p className="text-sm font-semibold text-gray-400">Tap to upload your photo</p>
                  <p className="text-xs text-gray-300 mt-1">Full-body photo works best</p>
                </>
              )}
              <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={e => handleFile(e.target.files[0])} />
            </div>
            {preview && (
              <button onClick={() => { setPhoto(null); setPreview(null); setResultUrl(null); }}
                className="w-full py-2 text-sm font-semibold text-gray-400 hover:text-brand-red transition-colors">
                Remove photo
              </button>
            )}

            {/* Selected product */}
            {productImageUrl && (
              <div className="flex items-center gap-3 bg-silk-warm rounded-xl p-3">
                <img src={productImageUrl} alt={productTitle} className="w-14 h-16 object-cover rounded-lg shrink-0" />
                <div>
                  <p className="text-xs text-gray-400 font-semibold">Selected Saree</p>
                  <p className="text-sm font-bold text-charcoal-900 line-clamp-2">{productTitle}</p>
                </div>
              </div>
            )}

            {error && <p className="text-sm text-red-500 font-medium">{error}</p>}

            <button onClick={analyze} disabled={loading || !photo || !productImageUrl}
              className="btn-rainbow w-full py-3.5 flex items-center justify-center gap-2 font-bold disabled:opacity-50">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? 'Generating…' : 'Try It On'}
            </button>
          </div>

          {/* Result + size */}
          <div className="space-y-4">
            {resultUrl ? (
              <TryOnViewer resultUrl={resultUrl} originalPhoto={preview} productTitle={productTitle} />
            ) : (
              <div className="bg-white rounded-3xl border-2 border-dashed border-gray-200 h-80 flex flex-col items-center justify-center gap-3 shadow-card">
                <Upload className="w-12 h-12 text-gray-200" />
                <p className="text-sm text-gray-400 text-center px-4">Your try-on result will appear here after uploading your photo and clicking "Try It On"</p>
              </div>
            )}
            {sizeInfo && <SizeEstimator sizeInfo={sizeInfo} readOnly />}
          </div>
        </div>
      </div>
    </div>
  );
}
