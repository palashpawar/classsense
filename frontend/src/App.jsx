import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import StudentView from './pages/StudentView';
import ProfessorDashboard from './pages/ProfessorDashboard';

function HomePage() {
  // Generate a random session ID for demo purposes
  const generateSessionId = () => {
    return `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  const [sessionId] = React.useState(generateSessionId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-xl p-8 md:p-12">
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-3">
            ClassSense
          </h1>
          <p className="text-lg text-gray-600">
            Real-Time Classroom Comprehension Tracker
          </p>
        </div>

        <div className="space-y-4 mb-8">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800 font-medium">
              Session ID: <span className="font-mono">{sessionId}</span>
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <Link
            to={`/student/${sessionId}`}
            className="group block bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1"
          >
            <div className="text-3xl mb-2">📱</div>
            <h2 className="text-xl font-bold mb-2">Student View</h2>
            <p className="text-blue-100 text-sm">
              Tap emotion buttons to send feedback during class
            </p>
          </Link>

          <Link
            to={`/professor/${sessionId}`}
            className="group block bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1"
          >
            <div className="text-3xl mb-2">📊</div>
            <h2 className="text-xl font-bold mb-2">Professor Dashboard</h2>
            <p className="text-purple-100 text-sm">
              Monitor real-time comprehension and get AI insights
            </p>
          </Link>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-200">
          <h3 className="font-semibold text-gray-900 mb-3">How it works:</h3>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start">
              <span className="mr-2">1.</span>
              <span>Students tap emotion buttons during class to signal comprehension</span>
            </li>
            <li className="flex items-start">
              <span className="mr-2">2.</span>
              <span>Professor sees real-time confusion graph and emotion stream</span>
            </li>
            <li className="flex items-start">
              <span className="mr-2">3.</span>
              <span>AI analyzes patterns and suggests likely student questions</span>
            </li>
            <li className="flex items-start">
              <span className="mr-2">4.</span>
              <span>Spike detection alerts professor when confusion rises suddenly</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/student/:sessionId" element={<StudentView />} />
        <Route path="/professor/:sessionId" element={<ProfessorDashboard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
