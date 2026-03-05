import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import PassportVerification from './pages/PassportVerification';
import SuccessScreen from './pages/SuccessScreen';

const App: React.FC = () => {
  return (
    <Router>
      <div className="min-h-screen max-w-md mx-auto bg-white shadow-lg overflow-hidden flex flex-col">
        <Routes>
          <Route path="/" element={<Navigate to="/passport" replace />} />
          <Route path="/passport" element={<PassportVerification />} />
          <Route path="/success" element={<SuccessScreen />} />
        </Routes>
      </div>
    </Router>
  );
};

export default App;
