import React, { useEffect } from 'react';
import { CheckCircle2, Download, ArrowRight } from 'lucide-react';
import confetti from 'canvas-confetti';

const SuccessScreen: React.FC = () => {
  useEffect(() => {
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 }
    });
  }, []);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-blue-50 to-white">
      <div className="bg-green-100 p-6 rounded-full mb-8">
        <CheckCircle2 className="w-20 h-20 text-green-600" />
      </div>

      <h1 className="text-3xl font-bold text-gray-900 mb-2">Congratulations!</h1>
      <p className="text-gray-600 mb-12">Your account has been successfully set up and is now ready for use.</p>

      <div className="w-full bg-white rounded-2xl p-6 shadow-xl border border-blue-100 mb-12">
        <div className="flex justify-between items-center mb-4 pb-4 border-b border-gray-100">
          <span className="text-gray-500">Account Status</span>
          <span className="text-green-600 font-bold bg-green-50 px-3 py-1 rounded-full text-sm">ACTIVE</span>
        </div>
        <div className="space-y-3">
          <div className="flex justify-between">
            <span className="text-gray-500 text-sm">Account Number</span>
            <span className="font-mono font-medium">**** **** 4829</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500 text-sm">Customer ID</span>
            <span className="font-mono font-medium">KYC-99210</span>
          </div>
        </div>
      </div>

      <div className="w-full space-y-4">
        <button className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-4 rounded-xl font-bold text-lg shadow-lg hover:bg-blue-700 transition-all active:scale-[0.98]">
          Download Welcome Kit
          <Download className="w-5 h-5" />
        </button>
        <button className="w-full text-blue-600 font-semibold py-2">
          View Dashboard
        </button>
      </div>
    </div>
  );
};

export default SuccessScreen;
