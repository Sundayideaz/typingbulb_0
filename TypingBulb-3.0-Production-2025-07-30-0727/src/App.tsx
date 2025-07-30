import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ViewMode } from './types';
import { useAuth } from './contexts/AuthContext';

import Navigation from './components/Navigation';
import WorkspaceInterface from './components/Workspace/WorkspaceInterface';
import TutorialInterface from './components/Tutorials/TutorialInterface';
import AnalyticsInterface from './components/Analytics/AnalyticsInterface';
import AuthInterface from './components/Auth/AuthInterface';
import EnhancedResetPasswordPage from './components/Auth/EnhancedResetPasswordPage';
import LandingPage from './pages/LandingPage';
import ResetPasswordSuccess from './components/Auth/ResetPasswordSuccess';
import EnhancedErrorBoundary from './components/EnhancedErrorBoundary';
import KeywordTestPage from './pages/KeywordTestPage';
import GICSImporterPage from './pages/GICSImporterPage';
import NodeInstructionsAdmin from './components/Admin/NodeInstructionsAdmin';
import { CompanyManagerPage } from './pages/CompanyManagerPage';

const MainApp: React.FC = () => {
  const { user, loading: authLoading } = useAuth();
  const [activeView, setActiveView] = useState<ViewMode>('workspace');
  const projectLoading = false; // Simplified: remove dependency

  // Show loading screen while authentication is being checked
  if (authLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading Typing Bulb...</p>
        </div>
      </div>
    );
  }

  // Show authentication interface if user is not logged in
  if (!user) {
    return <AuthInterface />;
  }

  const renderView = () => {
    if (projectLoading) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-600 dark:text-slate-400">Loading projects...</p>
          </div>
        </div>
      );
    }

    switch (activeView) {
      case 'workspace':
        return (
          <EnhancedErrorBoundary>
            <WorkspaceInterface />
          </EnhancedErrorBoundary>
        );
      case 'analytics':
        return (
          <EnhancedErrorBoundary>
            <AnalyticsInterface />
          </EnhancedErrorBoundary>
        );
      case 'tutorials':
        return (
          <EnhancedErrorBoundary>
            <TutorialInterface />
          </EnhancedErrorBoundary>
        );
      case 'admin':
        return (
          <EnhancedErrorBoundary>
            <NodeInstructionsAdmin />
          </EnhancedErrorBoundary>
        );
      default:
        return (
          <EnhancedErrorBoundary>
            <WorkspaceInterface />
          </EnhancedErrorBoundary>
        );
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 transition-colors duration-300">
      <Navigation activeView={activeView} onViewChange={setActiveView} />
      <div className="flex-1 overflow-hidden">
        {renderView()}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <Router>
      <EnhancedErrorBoundary>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/app" element={<MainApp />} /> 
          <Route path="/auth/reset-password" element={<EnhancedResetPasswordPage />} />
          <Route path="/reset-password-success" element={<ResetPasswordSuccess />} />
          <Route path="/auth/callback" element={<MainApp />} />
          <Route path="/dashboard" element={<MainApp />} />
          <Route path="/auth/dashboard" element={<MainApp />} />
          <Route path="/keyword-test" element={<KeywordTestPage />} />
          <Route path="/gics-importer" element={<GICSImporterPage />} />
          <Route path="/admin/node-instructions" element={<NodeInstructionsAdmin />} />
          <Route path="/company-manager" element={<CompanyManagerPage />} />
        </Routes>
      </EnhancedErrorBoundary>
    </Router>
  );
};

export default App;