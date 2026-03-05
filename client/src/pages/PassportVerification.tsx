import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Upload, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

const PassportVerification: React.FC = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'success' | 'error'>('idle');
  const [preview, setPreview] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<any>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
        simulateOCR();
      };
      reader.readAsDataURL(file);
    }
  };

  const simulateOCR = () => {
    setStatus('processing');
    setTimeout(() => {
      setExtractedData({
        name: "JOHN DOE",
        dob: "1990-01-01",
        passportNumber: "Z1234567",
        expiry: "2030-12-31",
        parentName: "RICHARD DOE"
      });
      setStatus('success');
    }, 2000);
  };

  return (
    <div className="p-6 flex-1 flex flex-col">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Passport Verification</h1>
        <p className="text-gray-500">Please upload the front page of your passport</p>
      </div>

      <div className="flex-1 flex flex-col gap-4">
        {!preview && (
          <label className="border-2 border-dashed border-gray-300 rounded-xl p-12 flex flex-col items-center justify-center gap-4 cursor-pointer hover:border-blue-500 transition-colors">
            <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
            <div className="bg-blue-50 p-4 rounded-full">
              <Upload className="w-8 h-8 text-blue-600" />
            </div>
            <span className="font-medium text-gray-700">Tap to upload or drag & drop</span>
            <span className="text-sm text-gray-400">JPG, PNG up to 5MB</span>
          </label>
        )}

        {preview && status === 'processing' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-4">
            <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
            <p className="text-lg font-medium">Extracting details...</p>
          </div>
        )}

        {status === 'success' && extractedData && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-green-800 font-medium">Details Extracted Successfully</p>
                <p className="text-green-700 text-sm">Please verify the information below</p>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl overflow-hidden mb-8">
              <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <span className="text-sm font-semibold text-gray-500 uppercase">Passport Details</span>
                <button onClick={() => { setPreview(null); setStatus('idle'); }} className="text-blue-600 text-sm font-medium">Retake</button>
              </div>
              <div className="p-4 space-y-4">
                <DetailRow label="Full Name" value={extractedData.name} />
                <DetailRow label="DOB" value={extractedData.dob} />
                <DetailRow label="Passport No." value={extractedData.passportNumber} />
                <DetailRow label="Expiry Date" value={extractedData.expiry} />
                <DetailRow label="Parent Name" value={extractedData.parentName} />
              </div>
            </div>

            <button 
              onClick={() => navigate('/success')}
              className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-blue-700 transition-colors shadow-lg"
            >
              Confirm & Continue
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const DetailRow = ({ label, value }: { label: string, value: string }) => (
  <div className="flex justify-between items-center">
    <span className="text-gray-500 text-sm">{label}</span>
    <span className="font-semibold text-gray-900">{value}</span>
  </div>
);

export default PassportVerification;
